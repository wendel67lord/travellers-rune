// Installer for Travellers Rune on Linux. Everything goes into the user's own folders, so it never needs a password.
package main

import (
	"archive/zip"
	"bufio"
	"bytes"
	"crypto/sha256"
	"embed"
	"encoding/hex"
	"errors"
	"fmt"
	"io"
	"io/fs"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"runtime"
	"strings"
	"syscall"
	"time"
)

//go:embed app
var app embed.FS

const engine = "45.8.2" // the Electron release that draws the game

var releases = "https://github.com/electron/electron/releases/download/"

func main() {
	if v := os.Getenv("TR_RELEASES"); v != "" {
		releases = v
	}
	home, err := os.UserHomeDir()
	if err != nil {
		stop("Your home folder could not be found.", err)
	}
	if os.Geteuid() == 0 && os.Getenv("TR_ROOT") == "" {
		stop("Run this as yourself, without sudo. It installs into your own home folder.", nil)
	}
	data := os.Getenv("XDG_DATA_HOME")
	if data == "" {
		data = filepath.Join(home, ".local", "share")
	}
	dir, entry := filepath.Join(data, "travellers-rune"), filepath.Join(data, "applications", "travellers-rune.desktop")
	desk := desktopDir(home)
	icon := ""
	if desk != "" {
		icon = filepath.Join(desk, "travellers-rune.desktop")
	}
	link := filepath.Join(home, ".local", "bin", "travellers-rune")
	if len(os.Args) > 1 && os.Args[1] == "--remove" {
		os.RemoveAll(dir)
		os.Remove(entry)
		if icon != "" {
			os.Remove(icon)
		}
		os.Remove(link)
		fmt.Println("Travellers Rune is removed. Your saves are still in ~/.config/travellers-rune.")
		return
	}
	ui := newUI()
	defer ui.close()
	if err := os.MkdirAll(dir, 0o755); err != nil {
		ui.stop("The game folder could not be made.", err)
	}
	eng := filepath.Join(dir, "engine")
	mark := filepath.Join(eng, "ENGINE_OK")
	if b, _ := os.ReadFile(mark); string(b) != engine {
		if err := fetchEngine(dir, eng, ui); err != nil {
			ui.stop("The game engine could not be downloaded. Check your internet connection and run this again.", err)
		}
		if err := os.WriteFile(mark, []byte(engine), 0o644); err != nil {
			ui.stop("The game engine could not be saved.", err)
		}
	}
	ui.say(92, "Putting the game in place")
	res := filepath.Join(eng, "resources", "app")
	fresh := res + ".new"
	os.RemoveAll(fresh)
	err = fs.WalkDir(app, "app", func(p string, d fs.DirEntry, err error) error {
		if err != nil {
			return err
		}
		to := filepath.Join(fresh, strings.TrimPrefix(p, "app"))
		if d.IsDir() {
			return os.MkdirAll(to, 0o755)
		}
		b, err := app.ReadFile(p)
		if err != nil {
			return err
		}
		return os.WriteFile(to, b, 0o644)
	})
	if err != nil {
		ui.stop("The game files could not be copied.", err)
	}
	ui.say(94, "Fetching the lettering")
	old := filepath.Join(res, "game")
	if fetchFonts(filepath.Join(fresh, "game")) != nil { // offline or refused: keep what an earlier install had, or use plain letters
		if m, _ := filepath.Glob(filepath.Join(old, "font*")); len(m) > 0 {
			for _, f := range m {
				if b, err := os.ReadFile(f); err == nil {
					os.WriteFile(filepath.Join(fresh, "game", filepath.Base(f)), b, 0o644)
				}
			}
		}
	}
	os.RemoveAll(res)
	if err := os.Rename(fresh, res); err != nil {
		ui.stop("The game files could not be put in place.", err)
	}
	run := filepath.Join(dir, "travellers-rune")
	b, _ := app.ReadFile("app/run.sh")
	if err := writeOver(run, b, 0o755); err != nil {
		ui.stop("The start script could not be written.", err)
	}
	pic, _ := app.ReadFile("app/icon.png")
	os.WriteFile(filepath.Join(dir, "icon.png"), pic, 0o644)
	if self, err := os.Executable(); err == nil && self != filepath.Join(dir, "uninstall") {
		if b, err := os.ReadFile(self); err == nil {
			writeOver(filepath.Join(dir, "installer"), b, 0o755)
			writeOver(filepath.Join(dir, "uninstall"), []byte("#!/bin/sh\nexec \"$(dirname \"$(readlink -f \"$0\")\")/installer\" --remove\n"), 0o755)
		}
	}
	ui.say(97, "Adding it to your menu and desktop")
	q := strings.NewReplacer(`\`, `\\\\`, `"`, `\\"`, "`", "\\\\`", "$", `\\$`, "%", "%%").Replace(run)
	text := "[Desktop Entry]\nType=Application\nName=Travellers Rune\nComment=Dark fantasy survival\nExec=\"" + q + "\"\nIcon=" + strings.ReplaceAll(filepath.Join(dir, "icon.png"), `\`, `\\`) + "\nCategories=Game;\nTerminal=false\nStartupWMClass=travellers-rune\n"
	os.MkdirAll(filepath.Dir(entry), 0o755)
	if err := writeOver(entry, []byte(text), 0o755); err != nil {
		ui.stop("The menu entry could not be written.", err)
	}
	if icon != "" && writeOver(icon, []byte(text), 0o755) == nil {
		quiet("gio", "set", icon, "metadata::trusted", "true") // GNOME otherwise asks before starting it
	}
	quiet("update-desktop-database", filepath.Dir(entry))
	os.MkdirAll(filepath.Dir(link), 0o755)
	if st, err := os.Lstat(link); err != nil || st.Mode()&os.ModeSymlink != 0 {
		os.Remove(link)
		os.Symlink(run, link)
	}
	if miss := missing(filepath.Join(eng, "travellers-rune")); miss != "" {
		ui.stop("The game is installed, but your system lacks something it needs: "+miss+". Install it with your package manager, then start Travellers Rune.", nil)
	}
	ui.say(100, "Done")
	ui.close()
	fmt.Println("\nTravellers Rune is installed. Start it from your applications menu or your desktop.")
	if os.Getenv("TR_NOSTART") == "" {
		c := exec.Command(run)
		c.Dir = dir
		c.SysProcAttr = &syscall.SysProcAttr{Setsid: true} // stays open when the terminal closes
		c.Start()
	}
}

func fetchEngine(dir, eng string, ui *ui) error {
	arch := map[string]string{"amd64": "x64", "arm64": "arm64"}[runtime.GOARCH]
	name := "electron-v" + engine + "-linux-" + arch + ".zip"
	base := releases + "v" + engine + "/"
	ui.say(1, "Getting the official checksum")
	sums, err := get(base+"SHASUMS256.txt", "")
	if err != nil {
		return err
	}
	want := ""
	for sc := bufio.NewScanner(bytes.NewReader(sums)); sc.Scan(); {
		f := strings.Fields(sc.Text())
		if len(f) == 2 && strings.TrimPrefix(f[1], "*") == name {
			want = strings.ToLower(f[0])
		}
	}
	if len(want) != 64 {
		return errors.New("no checksum listed for " + name)
	}
	zipPath := filepath.Join(dir, "engine.zip.part")
	defer os.Remove(zipPath)
	res, err := http.Get(base + name)
	if err != nil {
		return err
	}
	defer res.Body.Close()
	if res.StatusCode != 200 {
		return fmt.Errorf("the server answered %s", res.Status)
	}
	f, err := os.Create(zipPath)
	if err != nil {
		return err
	}
	h, buf, got, last := sha256.New(), make([]byte, 1<<17), int64(0), time.Time{}
	for {
		n, rerr := res.Body.Read(buf)
		if n > 0 {
			if _, err := f.Write(buf[:n]); err != nil {
				f.Close()
				return err
			}
			h.Write(buf[:n])
			got += int64(n)
			if time.Since(last) > 200*time.Millisecond {
				last = time.Now()
				pct := 2
				if res.ContentLength > 0 {
					pct = 2 + int(got*78/res.ContentLength)
				}
				ui.say(pct, fmt.Sprintf("Downloading the game engine, %d of %d MB", got>>20, res.ContentLength>>20))
			}
		}
		if rerr == io.EOF {
			break
		}
		if rerr != nil {
			f.Close()
			return rerr
		}
	}
	if err := f.Close(); err != nil {
		return err
	}
	if hex.EncodeToString(h.Sum(nil)) != want {
		return errors.New("the download does not match the official checksum, so it was thrown away")
	}
	ui.say(82, "Unpacking the game engine")
	fresh := eng + ".new"
	os.RemoveAll(fresh)
	if err := unzip(zipPath, fresh); err != nil {
		os.RemoveAll(fresh)
		return err
	}
	if err := os.Rename(filepath.Join(fresh, "electron"), filepath.Join(fresh, "travellers-rune")); err != nil {
		return err
	}
	os.Remove(filepath.Join(fresh, "resources", "default_app.asar"))
	os.RemoveAll(eng)
	return os.Rename(fresh, eng)
}

func unzip(from, to string) error {
	z, err := zip.OpenReader(from)
	if err != nil {
		return err
	}
	defer z.Close()
	for _, e := range z.File {
		p := filepath.Join(to, e.Name)
		if !strings.HasPrefix(p, filepath.Clean(to)+string(os.PathSeparator)) {
			return errors.New("the engine archive has an odd path in it")
		}
		if e.FileInfo().IsDir() {
			if err := os.MkdirAll(p, 0o755); err != nil {
				return err
			}
			continue
		}
		if !e.Mode().IsRegular() {
			return errors.New("the engine archive has an odd file in it")
		}
		os.MkdirAll(filepath.Dir(p), 0o755)
		r, err := e.Open()
		if err != nil {
			return err
		}
		w, err := os.OpenFile(p, os.O_CREATE|os.O_TRUNC|os.O_WRONLY, e.Mode().Perm()|0o600)
		if err != nil {
			r.Close()
			return err
		}
		_, err = io.Copy(w, r)
		r.Close()
		if e2 := w.Close(); err == nil {
			err = e2
		}
		if err != nil {
			return err
		}
	}
	return nil
}

// The two typefaces the menus use, kept next to the game so it looks right offline.
func fetchFonts(game string) error {
	src := "https://fonts.googleapis.com/css2?family=Alegreya+Sans:wght@400;500;700&family=IM+Fell+English&display=swap"
	if v := os.Getenv("TR_FONTS"); v != "" {
		src = v
	}
	css, err := get(src, "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.0.0 Safari/537.36")
	if err != nil {
		return err
	}
	n := 0
	var bad error
	out := regexp.MustCompile(`url\((https?://[^)\s]+)\)`).ReplaceAllFunc(css, func(m []byte) []byte {
		if bad != nil {
			return m
		}
		b, err := get(string(m[4:len(m)-1]), "")
		if err != nil {
			bad = err
			return m
		}
		n++
		f := fmt.Sprintf("font%d.woff2", n)
		bad = os.WriteFile(filepath.Join(game, f), b, 0o644)
		return []byte("url(" + f + ")")
	})
	if bad == nil && n == 0 {
		bad = errors.New("no fonts listed")
	}
	if bad != nil {
		m, _ := filepath.Glob(filepath.Join(game, "font*.woff2"))
		for _, f := range m {
			os.Remove(f)
		}
		return bad
	}
	return os.WriteFile(filepath.Join(game, "fonts.css"), out, 0o644)
}

func get(url, agent string) ([]byte, error) {
	q, err := http.NewRequest("GET", url, nil)
	if err != nil {
		return nil, err
	}
	if agent != "" {
		q.Header.Set("User-Agent", agent)
	}
	res, err := (&http.Client{Timeout: 40 * time.Second}).Do(q)
	if err != nil {
		return nil, err
	}
	defer res.Body.Close()
	if res.StatusCode != 200 {
		return nil, fmt.Errorf("the server answered %s", res.Status)
	}
	return io.ReadAll(io.LimitReader(res.Body, 8<<20))
}

func writeOver(p string, b []byte, mode os.FileMode) error { // a file in use can be replaced, not rewritten
	t := p + ".tmp"
	if err := os.WriteFile(t, b, mode); err != nil {
		return err
	}
	os.Chmod(t, mode)
	return os.Rename(t, p)
}

func desktopDir(home string) string {
	if b, err := exec.Command("xdg-user-dir", "DESKTOP").Output(); err == nil {
		if d := strings.TrimSpace(string(b)); d != "" && filepath.Clean(d) != filepath.Clean(home) {
			if st, err := os.Stat(d); err == nil && st.IsDir() {
				return d
			}
		}
	}
	if d := filepath.Join(home, "Desktop"); func() bool { st, err := os.Stat(d); return err == nil && st.IsDir() }() {
		return d
	}
	return ""
}

func missing(bin string) string {
	b, err := exec.Command("ldd", bin).Output()
	if err != nil {
		return ""
	}
	var out []string
	for _, l := range strings.Split(string(b), "\n") {
		if strings.Contains(l, "not found") {
			out = append(out, strings.Fields(l)[0])
		}
	}
	return strings.Join(out, ", ")
}

func quiet(name string, a ...string) { exec.Command(name, a...).Run() }

/* ---- progress: in the terminal, or in a small window when started with a double-click ---- */
type ui struct {
	tty  bool
	cmd  *exec.Cmd
	pipe io.WriteCloser
}

func newUI() *ui {
	u := &ui{}
	if st, err := os.Stdout.Stat(); err == nil && st.Mode()&os.ModeCharDevice != 0 {
		u.tty = true
		return u
	}
	c := exec.Command("zenity", "--progress", "--title=Travellers Rune", "--text=Starting", "--percentage=0", "--auto-close", "--no-cancel", "--width=420")
	if p, err := c.StdinPipe(); err == nil && c.Start() == nil {
		u.cmd, u.pipe = c, p
	}
	return u
}
func (u *ui) say(pct int, text string) {
	if u.pipe != nil {
		fmt.Fprintf(u.pipe, "%d\n# %s\n", pct, text)
		return
	}
	if u.tty {
		fmt.Printf("\r\033[K%3d%%  %s", pct, text)
	} else {
		fmt.Printf("%3d%%  %s\n", pct, text)
	}
}
func (u *ui) close() {
	if u.pipe != nil {
		u.pipe.Close()
		u.cmd.Wait()
		u.pipe = nil
	}
}
func (u *ui) stop(text string, err error) {
	if u.tty {
		fmt.Println()
	}
	if u.pipe != nil {
		u.cmd.Process.Kill()
		u.pipe = nil
	}
	stop(text, err)
}
func stop(text string, err error) {
	fmt.Fprintln(os.Stderr, text)
	if err != nil {
		fmt.Fprintln(os.Stderr, "Reason:", err)
		text += "\n\n" + err.Error()
	}
	if st, e := os.Stdout.Stat(); e != nil || st.Mode()&os.ModeCharDevice == 0 {
		if exec.Command("zenity", "--error", "--title=Travellers Rune", "--width=420", "--no-markup", "--text="+text).Run() != nil {
			exec.Command("kdialog", "--error", text).Run()
		}
	}
	os.Exit(1)
}
