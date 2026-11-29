'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Alert, Field, Meter } from '@/components/Form';
import { ApiError } from '@/lib/api';
import { useSession } from '@/stores/sessionStore';
import { mapServerValidation, validateRegister, type RegisterErrors } from '@/lib/validation';

export function RegistroForm() {
  const { register } = useSession();
  const router = useRouter();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<RegisterErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [emailTaken, setEmailTaken] = useState(false);
  const [sending, setSending] = useState(false);

  /** Al salir de un campo se revisa solo ese campo. */
  const checkField = (field: keyof RegisterErrors) =>
    setErrors((e) => ({ ...e, [field]: validateRegister({ fullName, email, password })[field] }));

  const clear = (field: keyof RegisterErrors) => {
    setErrors((e) => ({ ...e, [field]: undefined }));
    setFormError(null);
    if (field === 'email') setEmailTaken(false);
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (sending) return;
    const local = validateRegister({ fullName, email, password });
    setErrors(local);
    setFormError(null);
    setEmailTaken(false);
    if (Object.keys(local).length) return;

    setSending(true);
    try {
      await register({ fullName: fullName.trim(), email: email.trim().toLowerCase(), password });
      // La bienvenida la muestra /inicio mientras `isNewAccount` sea true.
      router.replace('/inicio');
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setEmailTaken(true);
        setErrors({ email: 'Este correo ya tiene una cuenta en Trendy.' });
      } else if (err instanceof ApiError && err.status === 400) {
        const mapped = mapServerValidation(err.messages);
        setErrors(mapped);
        if (!Object.keys(mapped).length) setFormError('Revisa los datos e inténtalo de nuevo.');
      } else {
        setFormError(err instanceof Error ? err.message : 'Ocurrió un error inesperado.');
      }
      setSending(false);
    }
  };

  return (
    <div className="ficha">
      <div className="kick">Registro</div>
      <h1>Crea tu cuenta</h1>
      <p className="sub">Solo necesitas tu nombre, tu correo y una contraseña.</p>
      {formError && <Alert tone="error">{formError}</Alert>}
      <form onSubmit={onSubmit} noValidate aria-busy={sending}>
        <Field label="Nombre completo" name="fullName" autoComplete="name" placeholder="María Camila Pérez"
          value={fullName} disabled={sending} error={errors.fullName}
          onChange={(e) => { setFullName(e.target.value); clear('fullName'); }} onBlur={() => checkField('fullName')} />
        <Field label="Correo electrónico" name="email" type="email" autoComplete="email" placeholder="tucorreo@ejemplo.com"
          value={email} disabled={sending} error={errors.email}
          onChange={(e) => { setEmail(e.target.value); clear('email'); }} onBlur={() => checkField('email')} />
        {emailTaken && <p className="mu" style={{ margin: '-8px 0 14px', fontSize: 13 }}>¿Es tuyo? <Link href="/ingresar">Inicia sesión aquí</Link></p>}
        <Field label="Contraseña" name="password" type="password" autoComplete="new-password" placeholder="Entre 8 y 12 caracteres" maxLength={12}
          value={password} disabled={sending} error={errors.password}
          onChange={(e) => { setPassword(e.target.value); clear('password'); }} onBlur={() => checkField('password')}
          className={errors.password ? '' : password.length >= 8 ? 'ok' : ''}
          extra={<Meter length={password.length} />}
          hint={password.length === 0 ? 'Mínimo 8 caracteres' : password.length < 8 ? `Te faltan ${8 - password.length}` : 'Lista'}
          count={`${password.length}/12`} />
        <button className="btn" type="submit" disabled={sending}>{sending ? 'Creando tu cuenta…' : 'Crear cuenta'}</button>
      </form>
      <p className="foot">¿Ya tienes cuenta? <Link href="/ingresar">Inicia sesión</Link></p>
    </div>
  );
}
