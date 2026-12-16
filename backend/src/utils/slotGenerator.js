/**
 * Generates 30-minute time slots from an availability window.
 *
 * @param {string} startTime - e.g. "09:00"
 * @param {string} endTime   - e.g. "17:00"
 * @param {number} durationMinutes - slot duration in minutes (default 30)
 * @returns {Array<{start: string, end: string}>}
 */
const generateSlots = (startTime, endTime, durationMinutes = 30) => {
  const slots = [];
  const [startH, startM] = startTime.split(':').map(Number);
  const [endH, endM] = endTime.split(':').map(Number);

  let currentMinutes = startH * 60 + startM;
  const endMinutes = endH * 60 + endM;

  while (currentMinutes + durationMinutes <= endMinutes) {
    const slotStartH = String(Math.floor(currentMinutes / 60)).padStart(2, '0');
    const slotStartM = String(currentMinutes % 60).padStart(2, '0');
    const slotEnd = currentMinutes + durationMinutes;
    const slotEndH = String(Math.floor(slotEnd / 60)).padStart(2, '0');
    const slotEndM = String(slotEnd % 60).padStart(2, '0');

    slots.push({
      start: `${slotStartH}:${slotStartM}`,
      end: `${slotEndH}:${slotEndM}`,
    });

    currentMinutes += durationMinutes;
  }

  return slots;
};

module.exports = { generateSlots };
