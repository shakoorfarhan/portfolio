'use client';
import { useState } from "react";

export default function RegisterPage() {
    const [loading, setLoading] = useState(false);
    async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
      e.preventDefault();
      setLoading(true);
      const form = e.currentTarget;
      const body = {
        name: (form.elements.namedItem('name') as HTMLInputElement).value,
        email: (form.elements.namedItem('email') as HTMLInputElement).value,
        password: (form.elements.namedItem('password') as HTMLInputElement).value,
      };
      const res = await fetch('/api/auth/register', { method: 'POST', body: JSON.stringify(body) });
      setLoading(false);
      if (res.ok) window.location.href = '/dashboard';
      else alert((await res.json()).error || 'Failed');
    }
    return (
      <form onSubmit={onSubmit} className="max-w-md mx-auto space-y-3 p-6">
        <h1 className="text-2xl font-semibold">Create account</h1>
        <input name="name" placeholder="Name" className="border p-2 w-full" required />
        <input name="email" type="email" placeholder="Email" className="border p-2 w-full" required />
        <input name="password" type="password" placeholder="Password" className="border p-2 w-full" required />
        <button disabled={loading} className="bg-black text-white px-4 py-2 rounded">
          {loading ? 'Creating…' : 'Register'}
        </button>
      </form>
    );
  }