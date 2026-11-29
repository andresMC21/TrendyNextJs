import { describe, expect, it } from 'vitest';
import {
  mapServerValidation,
  validateEmailChange,
  validateLogin,
  validatePasswordChange,
  validateRegister,
} from '@/lib/validation';

const valid = { fullName: 'Ana Pérez', email: 'ana@trendy.local', password: 'secreta12' };

describe('validateRegister · correo', () => {
  it('acepta un correo válido', () => {
    expect(validateRegister(valid)).toEqual({});
  });

  it('exige el correo', () => {
    expect(validateRegister({ ...valid, email: '   ' }).email).toBe('Escribe tu correo.');
  });

  it.each(['sin-arroba', 'a@b', 'a@b.c', 'a b@c.co', '@c.co'])('rechaza %j', (email) => {
    expect(validateRegister({ ...valid, email }).email).toBe('Ese correo no parece válido.');
  });

  it('rechaza correos de más de 254 caracteres', () => {
    expect(validateRegister({ ...valid, email: `${'a'.repeat(250)}@x.co` }).email).toBeDefined();
  });
});

describe('validateRegister · contraseña y nombre', () => {
  it.each([['1234567', false], ['12345678', true], ['123456789012', true], ['1234567890123', false]])(
    'contraseña de %s: %s',
    (password, ok) => {
      const error = validateRegister({ ...valid, password }).password;
      expect(error === undefined).toBe(ok);
      if (!ok) expect(error).toBe('La contraseña debe tener entre 8 y 12 caracteres.');
    },
  );

  it('el nombre necesita al menos 2 caracteres recortados y máximo 100', () => {
    expect(validateRegister({ ...valid, fullName: ' A ' }).fullName).toBeDefined();
    expect(validateRegister({ ...valid, fullName: 'x'.repeat(101) }).fullName).toBeDefined();
    expect(validateRegister({ ...valid, fullName: 'Al' }).fullName).toBeUndefined();
  });

  it('junta varios errores a la vez', () => {
    expect(Object.keys(validateRegister({ fullName: '', email: '', password: '' })).sort()).toEqual(['email', 'fullName', 'password']);
  });
});

describe('validateLogin', () => {
  it('pide correo y contraseña', () => {
    expect(validateLogin({ email: '', password: '' })).toEqual({ email: 'Escribe tu correo.', password: 'Escribe tu contraseña.' });
  });

  it('no impone largo de contraseña: lo decide la API', () => {
    expect(validateLogin({ email: 'a@b.co', password: 'x' })).toEqual({});
  });

  it('revisa el formato del correo', () => {
    expect(validateLogin({ email: 'malo', password: 'x' }).email).toBe('Ese correo no parece válido.');
  });
});

describe('mapServerValidation', () => {
  it('traduce los mensajes de class-validator por campo', () => {
    expect(
      mapServerValidation(['email must be an email', 'password must be longer than or equal to 8 characters', 'fullName should not be empty']),
    ).toEqual({
      email: 'Ese correo no parece válido.',
      password: 'La contraseña debe tener entre 8 y 12 caracteres.',
      fullName: 'Revisa tu nombre (entre 2 y 100 caracteres).',
    });
  });

  it('ignora mensajes desconocidos', () => {
    expect(mapServerValidation(['otra cosa'])).toEqual({});
  });
});

describe('cambio de contraseña y de correo', () => {
  it('la contraseña nueva debe ser válida y distinta a la actual', () => {
    expect(validatePasswordChange({ currentPassword: '', newPassword: 'nueva1234' }).currentPassword).toBeDefined();
    expect(validatePasswordChange({ currentPassword: 'abc', newPassword: 'corta' }).newPassword).toBeDefined();
    expect(validatePasswordChange({ currentPassword: 'igual1234', newPassword: 'igual1234' }).newPassword).toBe(
      'La contraseña nueva debe ser distinta a la actual.',
    );
    expect(validatePasswordChange({ currentPassword: 'vieja1234', newPassword: 'nueva1234' })).toEqual({});
  });

  it('el correo nuevo debe ser válido y distinto al actual, sin importar mayúsculas', () => {
    const values = { currentPassword: 'x', newEmail: 'ANA@trendy.local' };
    expect(validateEmailChange(values, 'ana@trendy.local').newEmail).toBe('El correo nuevo debe ser distinto al actual.');
    expect(validateEmailChange({ ...values, newEmail: 'otro@trendy.local' }, 'ana@trendy.local')).toEqual({});
    expect(validateEmailChange({ currentPassword: '', newEmail: 'malo' }, 'ana@trendy.local')).toMatchObject({
      currentPassword: expect.any(String),
      newEmail: 'Ese correo no parece válido.',
    });
  });
});
