import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const control = (name) => screen.getByRole('combobox', { name });

/** Chooses an option of a dropdown. */
export async function choose(name, option) {
  await userEvent.click(control(name));
  await userEvent.click(within(screen.getByRole('listbox', { name })).getByRole('option', { name: option }));
}

/** Goes to a day such as "2027-01-26" by year, month and day. */
export async function pickDay(name, day) {
  await userEvent.click(control(name));
  const calendar = within(screen.getByRole('dialog', { name }));
  const [year, month, date] = day.split('-').map(Number);
  fireEvent.click(calendar.getByRole('button', { expanded: false }));
  const title = calendar.getByRole('button', { expanded: true });
  while (Number(title.textContent) !== year) {
    const before = title.textContent;
    fireEvent.click(calendar.getByRole('button', { name: Number(before) < year ? 'Next year' : 'Previous year' }));
    if (title.textContent === before) throw new Error(`${year} cannot be chosen`);
  }
  await userEvent.click(within(calendar.getByRole('group', { name: 'Month' })).getAllByRole('button')[month - 1]);
  await userEvent.click(calendar.getByRole('button', { name: new RegExp(`day ${date} `) }));
}

/** Chooses a time such as "18:30" on the clock. */
export async function pickTime(name, time) {
  await userEvent.click(control(name));
  const clock = within(screen.getByRole('dialog', { name }));
  const [hours, minutes] = time.split(':').map(Number);
  await userEvent.click(clock.getByRole('radio', { name: `${hours % 12 || 12} o’clock` }));
  await userEvent.click(clock.getByRole('radio', { name: hours < 12 ? 'am' : 'pm' }));
  await userEvent.click(clock.getByRole('radio', { name: `${minutes} minutes` }));
  await userEvent.click(clock.getByRole('button', { name: 'Done' }));
}
