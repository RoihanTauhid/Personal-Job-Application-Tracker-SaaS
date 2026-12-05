package security

import "testing"

func TestHashAndVerifyPassword(t *testing.T) {
	pw := "StrongPassword123!"
	hash, err := HashPassword(pw)
	if err != nil {
		t.Fatalf("HashPassword failed: %v", err)
	}
	if hash == pw {
		t.Fatal("password hash must not equal plaintext")
	}

	ok, err := VerifyPassword(pw, hash)
	if err != nil || !ok {
		t.Fatalf("expected password verification to succeed, ok=%v err=%v", ok, err)
	}

	ok, err = VerifyPassword("WrongPassword", hash)
	if err != nil || ok {
		t.Fatalf("expected wrong password to fail verification, ok=%v err=%v", ok, err)
	}
}
