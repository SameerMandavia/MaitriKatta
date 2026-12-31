import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import AskDialog from '../components/AskDialog.jsx';
import Dropdown from '../components/Dropdown.jsx';
import Field from '../components/Field.jsx';
import TimeField from '../components/TimeField.jsx';
import { useForm } from '../hooks/useForm.js';
import { ask } from '../lib/ask.js';
import { addMonths, weekday } from '../lib/indiaDays.js';
import { choose, pickTime } from './controls.js';

const press = (keys) => userEvent.keyboard(keys);

function Held({ start = '', onChange, ...props }) {
  const [value, setValue] = useState(start);
  return <Field {...props} value={value} onChange={(event) => { setValue(event.target.value); onChange?.(event.target.value); }} />;
}

describe('dropdown', () => {
  const options = [['', 'Any'], [1, 'Breads'], [2, 'Biryani'], [3, 'Drinks']];
  const show = (props) => {
    const onChange = vi.fn();
    render(<Held label="Category" as={Dropdown} options={options} onChange={onChange} {...props} />);
    return { onChange, box: screen.getByRole('combobox', { name: 'Category' }) };
  };
  const active = (box) => document.getElementById(box.getAttribute('aria-activedescendant'))?.textContent;

  it('works with the keyboard', async () => {
    const { onChange, box } = show();
    await userEvent.tab();
    expect(box).toHaveFocus();
    await press('{ArrowDown}');
    expect(box).toHaveAttribute('aria-expanded', 'true');
    await press('{ArrowDown}{ArrowDown}');
    expect(active(box)).toBe('Biryani');
    await press('{Escape}');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
    await press('{End}{Enter}');
    expect(onChange).toHaveBeenLastCalledWith('3');
    expect(box).toHaveTextContent('Drinks');
    expect(box).toHaveFocus();
    await press(' {Home}');
    expect(active(box)).toBe('Any');
    await press(' ');
    expect(onChange).toHaveBeenLastCalledWith('');
  });

  it('finds an option by its first letters', async () => {
    const { onChange, box } = show();
    box.focus();
    await press('b');
    expect(active(box)).toBe('Breads');
    await press('i');
    expect(active(box)).toBe('Biryani');
    await userEvent.tab();
    expect(onChange).toHaveBeenLastCalledWith('2');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('marks what is chosen, and closes on a press elsewhere', async () => {
    const { box } = show({ start: 2 });
    await userEvent.click(box);
    expect(screen.getByRole('option', { selected: true })).toHaveTextContent('Biryani');
    await userEvent.click(document.body);
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('gets the focus when a form finds it empty', async () => {
    function Form() {
      const { formRef, showErrors, field } = useForm({ category: '' });
      return <form ref={formRef} noValidate onSubmit={(event) => { event.preventDefault(); showErrors({ category: 'Choose a category.' }); }}><Field label="Category" as={Dropdown} options={options} {...field('category')} /><button type="submit">Save</button></form>;
    }
    render(<Form />);
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    const box = screen.getByRole('combobox', { name: 'Category' });
    expect(box).toHaveFocus();
    expect(box).toBeInvalid();
    expect(box).toHaveAccessibleDescription('Choose a category.');
    await choose('Category', 'Breads');
    expect(box).toBeValid();
  });
});

describe('calendar', () => {
  const show = (props) => {
    const onChange = vi.fn();
    render(<Held label="Day" type="date" onChange={onChange} {...props} />);
    return { onChange, box: screen.getByRole('combobox', { name: 'Day' }) };
  };

  it('counts months and weekdays', () => {
    expect(addMonths('2027-01-31', 1)).toBe('2027-02-28');
    expect(addMonths('2028-02-29', -12)).toBe('2027-02-28');
    expect(addMonths('2027-01-15', -1)).toBe('2026-12-15');
    expect(['2027-01-04', '2027-01-10'].map(weekday)).toEqual([0, 6]);
  });

  it('moves with the keyboard and gives the focus back', async () => {
    const { onChange, box } = show({ start: '2027-01-26' });
    expect(box).toHaveTextContent('26 Jan 2027');
    await userEvent.click(box);
    const on = (name) => expect(screen.getByRole('button', { name })).toHaveFocus();
    on('Tuesday 26 January 2027');
    await press('{ArrowDown}');
    on('Tuesday 2 February 2027');
    await press('{Home}{PageUp}{Shift>}{PageDown}{/Shift}');
    on('Saturday 1 January 2028');
    await press('{ArrowRight}{Enter}');
    expect(onChange).toHaveBeenCalledExactlyOnceWith('2028-01-02');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(box).toHaveFocus();
  });

  it('keeps to the first and the last day', async () => {
    const { onChange, box } = show({ start: '2027-01-26', min: '2027-01-25', max: '2027-02-03' });
    await userEvent.click(box);
    await userEvent.click(screen.getByRole('button', { name: 'Sunday 24 January 2027' }));
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Previous month' })).toHaveAttribute('aria-disabled', 'true');
    screen.getByRole('button', { name: 'Tuesday 26 January 2027' }).focus();
    await press('{PageDown}');
    expect(screen.getByRole('button', { name: 'Wednesday 3 February 2027' })).toHaveFocus();
    expect(screen.queryByRole('button', { name: 'Today' })).not.toBeInTheDocument();
  });

  it('can be emptied only where that makes sense', async () => {
    const { onChange, box } = show({ start: '2027-01-26' });
    await userEvent.click(box);
    await userEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(onChange).toHaveBeenCalledWith('');
    expect(box).toHaveTextContent('Choose a day');
    render(<Held label="Needed" type="date" start="2027-01-26" clearable={false} />);
    await userEvent.click(screen.getByRole('combobox', { name: 'Needed' }));
    expect(screen.queryByRole('button', { name: 'Clear' })).not.toBeInTheDocument();
  });
});

describe('clock', () => {
  it('offers a time that is not a multiple of five, and changes only what is pressed', async () => {
    const onChange = vi.fn();
    render(<Held label="Closes" as={TimeField} start="23:59" onChange={onChange} />);
    const box = screen.getByRole('combobox', { name: 'Closes' });
    expect(box).toHaveTextContent('11:59 pm');
    await userEvent.click(box);
    expect(screen.getByRole('radio', { name: '11 o’clock' })).toHaveFocus();
    expect(screen.getByRole('radio', { name: '59 minutes' })).toBeChecked();
    await userEvent.click(screen.getByRole('radio', { name: 'am' }));
    expect(onChange).toHaveBeenLastCalledWith('11:59');
    await press('{Escape}');
    expect(box).toHaveFocus();
    await pickTime('Closes', '00:30');
    expect(onChange).toHaveBeenLastCalledWith('00:30');
    expect(box).toHaveTextContent('12:30 am');
  });
});

describe('search', () => {
  it('has its own button to empty it', async () => {
    render(<Held label="Find" type="search" />);
    const box = screen.getByRole('searchbox', { name: 'Find' });
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    await userEvent.type(box, 'naan');
    await userEvent.click(screen.getByRole('button', { name: 'Clear the search' }));
    expect(box).toHaveValue('');
    expect(box).toHaveFocus();
  });
});

describe('question', () => {
  const question = { title: 'Leave?', text: 'It is lost.', yes: 'Leave', no: 'Stay' };

  it('answers with the button that is pressed, or no on Escape', async () => {
    render(<AskDialog />);
    for (const [act, expected] of [
      [(dialog) => userEvent.click(dialog.getByRole('button', { name: 'Leave' })), true],
      [(dialog) => userEvent.click(dialog.getByRole('button', { name: 'Stay' })), false],
      [() => fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true })), false],
    ]) {
      const answer = ask(question);
      await act(within(await screen.findByRole('dialog', { name: 'Leave?' })));
      expect(await answer).toBe(expected);
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    }
  });

  it('drops an older question for a newer one', async () => {
    render(<AskDialog />);
    const older = ask(question);
    ask({ ...question, title: 'Again?' });
    expect(await older).toBe(false);
    expect(await screen.findByRole('dialog', { name: 'Again?' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Stay' }));
  });
});
