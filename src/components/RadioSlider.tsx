'use client';

import { useId } from 'react';

type RadioSliderProps = {
  value: number;
  onChange: (km: number) => void;
  min?: number;
  max?: number;
  disabled?: boolean;
};

export function RadioSlider({ value, onChange, min = 1, max = 15, disabled }: RadioSliderProps) {
  const id = useId();
  return (
    <div className="radio-slider">
      <label htmlFor={id}>
        Radio de búsqueda: <strong>{value} km</strong>
      </label>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={1}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}
