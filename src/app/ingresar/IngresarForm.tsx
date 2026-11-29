'use client';

import { useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Field } from '@/components/Form';
import { ApiError } from '@/lib/api';
import { safeNext } from '@/lib/routes';
import { useSession } from '@/stores/sessionStore';
import { validateLogin, type LoginErrors } from '@/lib/validation';

export function IngresarForm() {
  const { login } = useSession();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<LoginErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const form = useRef<HTMLFormElement>(null);

  const shake = () =>
    form.current?.animate?.(
      [{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }],
      { duration: 260 },
    );

  /** Al salir de un campo se revisa solo ese campo. */
  const checkField = (field: keyof LoginErrors) =>
    setErrors((e) => ({ ...e, [field]: validateLogin({ email, password })[field] }));

  const change = (field: keyof LoginErrors) => {
    setErrors((e) => ({ ...e, [field]: undefined }));
    setFormError(null);
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (sending) return;
    const local = validateLogin({ email, password });
    setErrors(local);
    setFormError(null);
    if (Object.keys(local).length) {
      shake();
      return;
    }
    setSending(true);
    try {
      await login(email.trim().toLowerCase(), password);
      // `next` se lee aquí y no con useSearchParams: así el formulario se prerenderiza.
      router.replace(safeNext(new URLSearchParams(window.location.search).get('next')));
    } catch (err) {
      setFormError(
        err instanceof ApiError && (err.status === 401 || err.status === 400)
          ? 'El correo o la contraseña no coinciden. Revísalos e intenta de nuevo.'
          : err instanceof Error ? err.message : 'Ocurrió un error inesperado.',
      );
      shake();
      setSending(false);
    }
  };

  return (
    <div className="ficha">
      <Link className="back" href="/explorar">← Seguir explorando</Link>
      <div className="kick">Bienvenido a Trendy</div>
      <h1>Qué bueno verte.</h1>
      <p className="sub">Inicia sesión y continúa donde lo dejaste.</p>
      {formError && <div className="alert e" role="alert"><span aria-hidden="true">!</span><span>{formError}</span></div>}
      <form ref={form} onSubmit={onSubmit} noValidate aria-busy={sending}>
        <Field label="Correo electrónico" name="email" type="email" autoComplete="email" placeholder="tucorreo@ejemplo.com"
          value={email} disabled={sending} error={errors.email}
          onChange={(e) => { setEmail(e.target.value); change('email'); }} onBlur={() => checkField('email')} />
        <Field label="Contraseña" name="password" type="password" autoComplete="current-password" placeholder="Tu contraseña"
          value={password} disabled={sending} error={errors.password}
          onChange={(e) => { setPassword(e.target.value); change('password'); }} onBlur={() => checkField('password')} />
        <button className="btn" type="submit" disabled={sending}>{sending ? 'Ingresando…' : 'Entrar a mi cuenta →'}</button>
      </form>
      <p className="foot">¿Eres nuevo? <Link href="/registro">Crea tu cuenta</Link></p>
    </div>
  );
}
