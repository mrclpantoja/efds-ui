import { DateRangePicker, Field } from '@efds-ui/react';

export default function UmMes() {
  return (
    <Field label="Vigência">
      <DateRangePicker nameStart="vigencia_inicio" nameEnd="vigencia_fim" months={1} />
    </Field>
  );
}
