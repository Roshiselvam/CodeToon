import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";

export default function Register({ onLogin }) {
  const { signUp } = useAuth();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleRegister = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    const cleanName = fullName.trim();

    if (cleanName.length < 2) {
      setError("Please enter your name (at least 2 characters).");
      return;
    }

    setLoading(true);

    const { data, error } = await signUp(email, password, cleanName);

    if (error) {
      setError(error.message);
    } else if (data.session) {
      setMessage("Registration successful!");
    } else {
      setMessage(
        "Registration successful! Please check your email to confirm your account."
      );
    }

    setLoading(false);
  };

  return (
    <div className="auth-container">
      <form onSubmit={handleRegister} className="auth-form">
        <h1>Create Account</h1>
        <p>Join CodeToon today</p>

        <input
          type="text"
          placeholder="Your name"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          maxLength={40}
          required
        />

        <input
          type="email"
          placeholder="Email address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <input
          type="password"
          placeholder="Password (minimum 6 characters)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          minLength={6}
          required
        />

        {error && <p className="auth-error">{error}</p>}
        {message && <p>{message}</p>}

        <button type="submit" disabled={loading}>
          {loading ? "Creating account..." : "Register"}
        </button>

        <p>
          Already have an account?{" "}
          <button type="button" onClick={onLogin}>
            Login
          </button>
        </p>
      </form>
    </div>
  );
}