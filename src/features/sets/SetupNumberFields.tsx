// The numbers some characters need at setup: extra Village Idiots, the Xaan's X and Legion (spec section 7).
import { Field } from '../../ui/components/Field';

const numberFields: { characterId: string; label: string; min: number; max: number }[] = [
  { characterId: 'villageidiot', label: 'Extra Village Idiots (0 to 2)', min: 0, max: 2 },
  { characterId: 'xaan', label: 'Xaan: X', min: 1, max: 5 },
  { characterId: 'legion', label: 'How many Legion players', min: 1, max: 20 },
];

export function SetupNumberFields({ characterIds, numbers, onChange }: { characterIds: string[]; numbers: Record<string, number>; onChange(numbers: Record<string, number>): void }) {
  return (
    <>
      {numberFields.filter((field) => characterIds.includes(field.characterId)).map((field) => (
        <Field key={field.characterId} label={field.label} inline>
          <input type="number" min={field.min} max={field.max} value={numbers[field.characterId] ?? (field.min === 0 ? 0 : '')} onChange={(event) => onChange({ ...numbers, [field.characterId]: Number(event.target.value) })} />
        </Field>
      ))}
    </>
  );
}
