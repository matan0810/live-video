import { AREAS, COUNTRIES, isArea, isPlace, type Place } from '../../shared/channels/places';
import { placeName } from '../channels/placeNames';
import styles from './Admin.module.css';

interface PlaceFieldProps {
  place: Place | '';
  /** Only the parts of Israel, which regional radio is listed by. */
  isAreaOnly?: boolean;
  onChange: (place: Place | '') => void;
}

const byName = (a: Place, b: Place) => placeName(a, 'he').localeCompare(placeName(b, 'he'), 'he');
const SORTED_COUNTRIES = [...COUNTRIES].sort(byName);

/** Where the channel belongs: viewers find it by this, and regional radio is listed by it. */
export function PlaceField({ place, isAreaOnly = false, onChange }: PlaceFieldProps) {
  const options = (places: readonly Place[]) =>
    places.map((id) => (
      <option key={id} value={id}>
        {placeName(id, 'he')}
      </option>
    ));
  return (
    <label className={styles.field}>
      <span className={styles.label}>{isAreaOnly ? 'אזור' : 'מקום (לא חובה)'}</span>
      <select
        className={styles.input}
        value={isAreaOnly && place && !isArea(place) ? '' : place}
        onChange={(event) => {
          const { value } = event.target;
          if (value === '' || isPlace(value)) onChange(value);
        }}
      >
        <option value="">{isAreaOnly ? 'בלי אזור מסוים' : 'לא ידוע'}</option>
        {isAreaOnly ? (
          options(AREAS)
        ) : (
          <>
            <optgroup label="אזור בארץ">{options(AREAS)}</optgroup>
            <optgroup label="מדינה">{options(SORTED_COUNTRIES)}</optgroup>
          </>
        )}
      </select>
    </label>
  );
}
