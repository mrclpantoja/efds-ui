import { DatePicker, Field } from '@efds-ui/react';

export default function DoisMeses() {
  return (
    <Field label="Data da reunião">
      <DatePicker name="reuniao" months={2} />
    </Field>
  );
}
