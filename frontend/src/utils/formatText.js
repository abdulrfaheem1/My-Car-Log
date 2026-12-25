export function titleCase(value) {
  return String(value)
    .toLowerCase()
    .replace(/\b\w/g, letter => letter.toUpperCase());
}

export function calculateCarAverage(fields) {
  const normalized = fields.map(field => ({
    label: field.label.toLowerCase().replace(/[^a-z]/g, ''),
    value: Number(String(field.value ?? '').replace(/,/g, '').trim())
  }));
  const closingMileage = normalized.find(field =>
    field.label.includes('closingmileage') ||
    field.label.includes('closingodometer')
  );
  const startingMileage = normalized.find(field =>
    field.label === 'mileage' ||
    field.label === 'odometer' ||
    field.label.includes('distance')
  );
  const liters = normalized.find(field =>
    field.label.includes('litre') ||
    field.label.includes('liter') ||
    field.label === 'fuel'
  );
  if (
    !closingMileage ||
    !startingMileage ||
    !liters ||
    !Number.isFinite(closingMileage.value) ||
    !Number.isFinite(startingMileage.value) ||
    !Number.isFinite(liters.value) ||
    liters.value <= 0 ||
    closingMileage.value < startingMileage.value
  ) {
    return null;
  }
  return (closingMileage.value - startingMileage.value) / liters.value;
}
