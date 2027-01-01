import { DoorClosed, DoorOpen } from 'lucide-react';
import Field from '../components/Field.jsx';
import { useSite } from '../context/SiteContext.jsx';
import { ask } from '../lib/ask.js';
import { OUTLINE, SAVE } from './buttons.js';
import { Failure } from './parts.jsx';
import { Panel, SaveBar, SettingsPage } from './SettingsFrame.jsx';
import { useSaveSettings, useSettingsForm } from './useSettingsForm.js';

const FIELDS = { websiteClosedText: 'text' };

/** What customers see, in small. */
const Preview = ({ text }) => (
  <div aria-hidden="true" className="band flex items-center gap-4 overflow-hidden rounded-3xl p-5">
    <div className="min-w-0 flex-1">
      <p className="font-display text-3xl leading-none font-extrabold">We will be back soon</p>
      <p className="mt-2 text-xl leading-snug font-bold break-words whitespace-pre-line">{text}</p>
    </div>
    <img src="/images/empty-plate.svg" alt="" className="plate -mr-10 size-28 shrink-0 bg-white" />
  </div>
);

function Closed({ settings }) {
  const { closed } = useSite(); // `settings` stays as it was when the page opened
  const { busy, failure, save } = useSaveSettings();
  const { values, formRef, field, submit, bar } = useSettingsForm(settings, FIELDS);
  const change = async () => {
    if (!closed && !(await ask({ title: 'Close the website?', text: 'Customers cannot see the menu or order until you open it again. Orders that you already have carry on.', yes: 'Close the website', no: 'Keep it open' }))) return;
    await save({ websiteClosed: !closed });
  };
  return (
    <div className="grid max-w-3xl gap-5">
      <Panel title={closed ? 'The website is closed' : 'The website is open'}>
        <p role="status" className="-mt-2 mb-4">{closed ? 'Customers only see the page below. It stays closed until you open it.' : 'For trouble that a pause cannot solve, such as wrong prices everywhere or a power cut. Staff still see the whole website.'}</p>
        <button type="button" aria-disabled={busy} onClick={change} className={closed ? SAVE : `${OUTLINE} text-chilli!`}>
          {closed ? <DoorOpen aria-hidden="true" className="size-5 shrink-0" /> : <DoorClosed aria-hidden="true" className="size-5 shrink-0" />}
          {closed ? 'Open the website' : 'Close the website…'}
        </button>
        <Failure>{failure}</Failure>
      </Panel>
      <form ref={formRef} noValidate onSubmit={submit}>
        <Panel title="What customers see then">
          <div className="grid gap-5">
            <Preview text={values.websiteClosedText} />
            <Field label="Your words" hint="Say what is going on, or when you expect to be back." as="textarea" rows={3} maxLength={300} {...field('websiteClosedText')} />
            <p>They can still follow an order they placed, call you, and read your policies.</p>
          </div>
        </Panel>
        <SaveBar {...bar} />
      </form>
    </div>
  );
}

export default function ClosedPage() {
  return <SettingsPage title="Back soon page" text="Close the whole website for a while." form={Closed} />;
}
