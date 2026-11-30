'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Alert, Field, SelectField, TextAreaField } from '@/components/Form';
import { PhotoPicker } from '@/components/PhotoPicker';
import { ProductCard } from '@/components/ProductCard';
import { ApiError, type CreateProductBody, type Product, type ProductCondition } from '@/lib/api';
import { BARRIOS, barrioPorId } from '@/lib/barrios';
import { CATEGORIA, CONDICION } from '@/lib/format';
import { EMPTY_PRODUCT, type ProductFormValues } from '@/lib/productForm';
import { barrioMasCercano, pedirUbicacion } from '@/lib/ubicacion';
import { mapServerProductValidation, validateProduct, type ProductErrors, type ProductField } from '@/lib/validation';

type ProductFormProps = {
  initial?: ProductFormValues;
  submitLabel: string;
  onSubmit: (body: CreateProductBody) => Promise<void>;
  /** Avisa si hay cambios sin guardar (lo usa la pantalla de edición). */
  onDirtyChange?: (dirty: boolean) => void;
};

export function ProductForm({ initial = EMPTY_PRODUCT, submitLabel, onSubmit, onDirtyChange }: ProductFormProps) {
  const [values, setValues] = useState<ProductFormValues>(initial);
  const [touched, setTouched] = useState<Partial<Record<ProductField, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);
  const [serverErrors, setServerErrors] = useState<ProductErrors>({});
  const [formError, setFormError] = useState('');
  const [locationMsg, setLocationMsg] = useState('');
  const [usaGps, setUsaGps] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [busy, setBusy] = useState(false);

  const errors = validateProduct(values);
  const dirty = JSON.stringify(values) !== JSON.stringify(initial);

  useEffect(() => {
    onDirtyChange?.(dirty);
  }, [dirty, onDirtyChange]);

  const set = <K extends keyof ProductFormValues>(key: K, value: ProductFormValues[K]) => {
    setValues((v) => ({ ...v, [key]: value }));
    setServerErrors((s) => ({ ...s, [key]: undefined }));
  };
  const blur = (field: ProductField) => setTouched((t) => ({ ...t, [field]: true }));
  const show = (field: ProductField): string | undefined =>
    (touched[field] || submitted ? errors[field] : undefined) ?? serverErrors[field];

  const elegirBarrio = (id: string) => {
    set('neighborhoodId', id);
    const barrio = barrioPorId(id);
    if (barrio && !usaGps) set('location', { lat: barrio.lat, lng: barrio.lng });
    setLocationMsg('');
  };

  const usarMiUbicacion = async () => {
    setLocationMsg('');
    try {
      const punto = await pedirUbicacion();
      setUsaGps(true);
      setValues((v) => ({ ...v, location: punto, neighborhoodId: barrioMasCercano(punto).id }));
    } catch (e) {
      setLocationMsg(e instanceof Error ? e.message : 'No pudimos obtener tu ubicación.');
    }
  };

  const enviar = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    setFormError('');
    if (busy || photoBusy || Object.keys(errors).length > 0 || !values.location || !values.condition) return;

    const body: CreateProductBody = {
      photoUrl: values.photoUrl,
      title: values.title.trim(),
      description: values.description.trim(),
      category: values.category,
      condition: values.condition,
      location: values.location,
      neighborhoodId: values.neighborhoodId,
      acceptsBarter: values.acceptsBarter,
      ...(values.price.trim() ? { price: Number(values.price) } : {}),
    };

    setBusy(true);
    try {
      await onSubmit(body);
    } catch (e) {
      if (e instanceof ApiError) {
        const mapped = mapServerProductValidation(e.messages);
        setServerErrors(mapped);
        if (Object.keys(mapped).length === 0) setFormError(e.messages[0]);
        else setFormError('Revisa los campos marcados.');
      } else {
        setFormError('No pudimos guardar. Inténtalo de nuevo.');
      }
    } finally {
      setBusy(false);
    }
  };

  const preview: Product = {
    id: 'preview',
    title: values.title.trim() || 'El título de tu producto',
    description: values.description,
    price: Number(values.price) || 0,
    acceptsBarter: values.acceptsBarter,
    category: values.category,
    condition: values.condition || 'USADO',
    neighborhoodId: values.neighborhoodId || 'granada',
    photoUrl: values.photoUrl || null,
  };

  return (
    <div className="pub">
      <form className="ficha" noValidate onSubmit={enviar} aria-label="Formulario de producto">
        {formError && <Alert tone="error">{formError}</Alert>}

        <PhotoPicker
          value={values.photoUrl}
          onChange={(photo) => set('photoUrl', photo)}
          onBusyChange={setPhotoBusy}
          error={show('photoUrl')}
          disabled={busy}
        />

        <Field
          label="Título"
          value={values.title}
          maxLength={120}
          count={`${values.title.length}/120`}
          error={show('title')}
          onChange={(e) => set('title', e.target.value)}
          onBlur={() => blur('title')}
          disabled={busy}
        />

        <TextAreaField
          label="Descripción"
          rows={4}
          value={values.description}
          maxLength={2000}
          count={`${values.description.length}/2000`}
          error={show('description')}
          onChange={(e) => set('description', e.target.value)}
          onBlur={() => blur('description')}
          disabled={busy}
        />

        <SelectField label="Categoría" value={values.category} error={show('category')} onChange={(e) => set('category', e.target.value)} onBlur={() => blur('category')} disabled={busy}>
          <option value="">Elige una categoría</option>
          {Object.entries(CATEGORIA).map(([id, nombre]) => (
            <option key={id} value={id}>
              {nombre}
            </option>
          ))}
        </SelectField>

        <SelectField label="Condición" value={values.condition} error={show('condition')} onChange={(e) => set('condition', e.target.value as ProductCondition | '')} onBlur={() => blur('condition')} disabled={busy}>
          <option value="">Elige la condición</option>
          {Object.entries(CONDICION).map(([id, nombre]) => (
            <option key={id} value={id}>
              {nombre}
            </option>
          ))}
        </SelectField>

        <SelectField
          label="Barrio de entrega"
          value={values.neighborhoodId}
          error={show('neighborhoodId') ?? show('location')}
          hint={locationMsg || undefined}
          onChange={(e) => elegirBarrio(e.target.value)}
          onBlur={() => {
            blur('neighborhoodId');
            blur('location');
          }}
          disabled={busy}
        >
          <option value="">Elige un barrio</option>
          {BARRIOS.map((b) => (
            <option key={b.id} value={b.id}>
              {b.nombre}
            </option>
          ))}
        </SelectField>
        <button type="button" className="linkbtn" onClick={() => void usarMiUbicacion()} disabled={busy} style={{ marginBottom: 16 }}>
          Usar mi ubicación actual
        </button>

        <Field
          label="Precio (COP)"
          inputMode="decimal"
          value={values.price}
          hint="Déjalo vacío o en 0 si lo regalas."
          error={show('price')}
          onChange={(e) => set('price', e.target.value)}
          onBlur={() => blur('price')}
          disabled={busy}
        />

        <label className="checkrow" style={{ display: 'flex', gap: 10, alignItems: 'center', margin: '4px 0 20px' }}>
          <input type="checkbox" checked={values.acceptsBarter} onChange={(e) => set('acceptsBarter', e.target.checked)} disabled={busy} />
          <span>Acepto trueque</span>
        </label>

        <button className="btn" type="submit" disabled={busy || photoBusy} data-testid="guardar-producto">
          {busy ? 'Guardando…' : submitLabel}
        </button>
      </form>

      <aside className="prev" aria-label="Vista previa">
        <span className="lbl">
          <i /> Así se verá tu publicación
        </span>
        <ProductCard product={preview} preview />
      </aside>
    </div>
  );
}
