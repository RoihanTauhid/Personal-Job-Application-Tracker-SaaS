package storage

import (
	"bytes"
	"io"
	"testing"
)

func TestLocalStoragePathTraversalAndCRUD(t *testing.T) {
	store, err := NewLocalStorage(t.TempDir())
	if err != nil {
		t.Fatalf("NewLocalStorage: %v", err)
	}

	relPath, err := store.Save("user-123", "cv-abc.pdf", bytes.NewReader([]byte("%PDF-1.4 test")))
	if err != nil {
		t.Fatalf("Save failed: %v", err)
	}

	rc, err := store.Open(relPath)
	if err != nil {
		t.Fatalf("Open failed: %v", err)
	}
	data, _ := io.ReadAll(rc)
	_ = rc.Close()
	if string(data) != "%PDF-1.4 test" {
		t.Fatalf("unexpected file contents: %q", string(data))
	}

	// Path traversal attempts must fail
	for _, bad := range []string{"../etc/passwd", "../../secret", "/etc/passwd", "."} {
		if _, err := store.Open(bad); err == nil {
			t.Fatalf("expected error opening traversal path %q", bad)
		}
		if err := store.Delete(bad); err == nil {
			t.Fatalf("expected error deleting traversal path %q", bad)
		}
	}

	if err := store.DeleteUserDir("user-123"); err != nil {
		t.Fatalf("DeleteUserDir failed: %v", err)
	}
	if _, err := store.Open(relPath); err == nil {
		t.Fatal("expected Open to fail after DeleteUserDir")
	}
}
