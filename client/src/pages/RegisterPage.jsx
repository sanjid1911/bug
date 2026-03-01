import React, { useState } from 'react';

export default function RegisterPage({ onGoLogin }) {
  const [name,     setName]     = useState('');
  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');
  const [confirm,  setConfirm]  = useState('');
  const [error,    setError]    = useState('');
  const [success,  setSuccess]  = useState(false);
  const [loading,  setLoading]  = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (password !== confirm) { setError('Passwords do not match'); return; }
    setLoading(true);
    try {
      const res  = await fetch('/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.message || 'Registration failed'); return; }
      setSuccess(true);
    } catch { setError('Network error. Is the server running?'); }
    finally { setLoading(false); }
  }

  if (success) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-800 px-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-10 text-center animate-fade-in">
        <div className="text-5xl mb-4">✅</div>
        <h2 className="text-xl font-bold text-gray-800 mb-2">Account Created!</h2>
        <p className="text-gray-500 mb-6 text-sm">You can now sign in.</p>
        <button
          onClick={onGoLogin}
          className="w-full py-2.5 bg-[#8A6642] hover:bg-[#a97b50] text-white font-semibold rounded-lg transition-colors duration-200"
        >
          Go to Login
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-800 px-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-10 animate-fade-in">

        {/* Logo */}
        <div className="flex flex-col items-center mb-8">
          <img
            src="https://portal.octopi-digital.com/odl.gif"
            alt="logo"
            className="h-16 w-16 object-contain mb-3"
          />
          <h1 className="text-xl font-bold text-gray-800">QA Bug Tracker</h1>
          <p className="text-sm text-gray-500 mt-1">Create your account</p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg mb-5">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="form-group">
            <label>Full Name</label>
            <input type="text" value={name} onChange={e => setName(e.target.value)} placeholder="John Doe" required />
          </div>
          <div className="form-group">
            <label>Email</label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" required />
          </div>
          <div className="form-group">
            <label>Password</label>
            <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Min 6 characters" required minLength={6} />
          </div>
          <div className="form-group">
            <label>Confirm Password</label>
            <input type="password" value={confirm} onChange={e => setConfirm(e.target.value)} placeholder="Repeat password" required />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-[#8A6642] hover:bg-[#a97b50] text-white font-semibold rounded-lg transition-colors duration-200 disabled:opacity-60 mt-2"
          >
            {loading ? 'Creating…' : 'Create Account'}
          </button>
        </form>

        <p className="text-center mt-6 text-sm text-gray-500">
          Already have an account?{' '}
          <button
            onClick={onGoLogin}
            className="text-[#8A6642] font-semibold hover:underline bg-transparent border-none cursor-pointer"
          >
            Sign in
          </button>
        </p>
      </div>
    </div>
  );
}
