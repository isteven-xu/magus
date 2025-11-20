package api

import (
  "encoding/json"
  "net/http"
  "os"
  "path/filepath"
  "strings"

  "github.com/dagu-org/dagu/internal/common/config"
)

type fileItem struct {
  Name string `json:"name"`
  Path string `json:"path"`
  IsDir bool `json:"isDir"`
  Size int64 `json:"size"`
}

type putFileBody struct {
  Content string `json:"content"`
}

func (a *API) fsResolve(p string) (string, error) {
  base := a.config.Paths.DAGsDir
  full := filepath.Clean(filepath.Join(base, p))
  if !strings.HasPrefix(full, filepath.Clean(base)) {
    return "", &Error{Code: "forbidden", Message: "invalid path", HTTPStatus: http.StatusForbidden}
  }
  return full, nil
}

func (a *API) handleFSList(w http.ResponseWriter, r *http.Request) {
  q := r.URL.Query().Get("path")
  full, err := a.fsResolve(q)
  if err != nil {
    a.handleError(w, r, err)
    return
  }
  entries, err := os.ReadDir(full)
  if err != nil {
    a.handleError(w, r, &Error{Code: "not_found", Message: "path not found", HTTPStatus: http.StatusNotFound})
    return
  }
  var list []fileItem
  for _, e := range entries {
    info, _ := e.Info()
    list = append(list, fileItem{
      Name: e.Name(),
      Path: filepath.ToSlash(filepath.Join(q, e.Name())),
      IsDir: e.IsDir(),
      Size: func() int64 { if info != nil { return info.Size() }; return 0 }(),
    })
  }
  w.Header().Set("Content-Type", "application/json")
  _ = json.NewEncoder(w).Encode(map[string]any{"items": list})
}

func (a *API) handleFSGetFile(w http.ResponseWriter, r *http.Request) {
  q := r.URL.Query().Get("path")
  full, err := a.fsResolve(q)
  if err != nil {
    a.handleError(w, r, err)
    return
  }
  b, err := os.ReadFile(full)
  if err != nil {
    a.handleError(w, r, &Error{Code: "not_found", Message: "file not found", HTTPStatus: http.StatusNotFound})
    return
  }
  w.Header().Set("Content-Type", "application/json")
  _ = json.NewEncoder(w).Encode(map[string]any{"content": string(b)})
}

func (a *API) handleFSPutFile(w http.ResponseWriter, r *http.Request) {
  if err := a.isAllowed(config.PermissionWriteDAGs); err != nil {
    a.handleError(w, r, err)
    return
  }
  q := r.URL.Query().Get("path")
  full, err := a.fsResolve(q)
  if err != nil {
    a.handleError(w, r, err)
    return
  }
  var body putFileBody
  if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
    a.handleError(w, r, &Error{Code: "bad_request", Message: "invalid body", HTTPStatus: http.StatusBadRequest})
    return
  }
  if err := os.MkdirAll(filepath.Dir(full), 0o755); err != nil {
    a.handleError(w, r, &Error{Code: "internal_error", Message: "mkdir failed", HTTPStatus: http.StatusInternalServerError})
    return
  }
  if err := os.WriteFile(full, []byte(body.Content), 0o644); err != nil {
    a.handleError(w, r, &Error{Code: "internal_error", Message: "write failed", HTTPStatus: http.StatusInternalServerError})
    return
  }
  w.Header().Set("Content-Type", "application/json")
  _ = json.NewEncoder(w).Encode(map[string]any{"ok": true})
}

func (a *API) handleFSMkdir(w http.ResponseWriter, r *http.Request) {
  if err := a.isAllowed(config.PermissionWriteDAGs); err != nil {
    a.handleError(w, r, err)
    return
  }
  q := r.URL.Query().Get("path")
  full, err := a.fsResolve(q)
  if err != nil {
    a.handleError(w, r, err)
    return
  }
  if err := os.MkdirAll(full, 0o755); err != nil {
    a.handleError(w, r, &Error{Code: "internal_error", Message: "mkdir failed", HTTPStatus: http.StatusInternalServerError})
    return
  }
  w.Header().Set("Content-Type", "application/json")
  _ = json.NewEncoder(w).Encode(map[string]any{"ok": true})
}

func (a *API) handleFSTouch(w http.ResponseWriter, r *http.Request) {
  if err := a.isAllowed(config.PermissionWriteDAGs); err != nil {
    a.handleError(w, r, err)
    return
  }
  q := r.URL.Query().Get("path")
  full, err := a.fsResolve(q)
  if err != nil {
    a.handleError(w, r, err)
    return
  }
  if err := os.MkdirAll(filepath.Dir(full), 0o755); err != nil {
    a.handleError(w, r, &Error{Code: "internal_error", Message: "mkdir failed", HTTPStatus: http.StatusInternalServerError})
    return
  }
  if _, err := os.Stat(full); err == nil {
    w.Header().Set("Content-Type", "application/json")
    _ = json.NewEncoder(w).Encode(map[string]any{"ok": true})
    return
  }
  if err := os.WriteFile(full, []byte(""), 0o644); err != nil {
    a.handleError(w, r, &Error{Code: "internal_error", Message: "write failed", HTTPStatus: http.StatusInternalServerError})
    return
  }
  w.Header().Set("Content-Type", "application/json")
  _ = json.NewEncoder(w).Encode(map[string]any{"ok": true})
}
