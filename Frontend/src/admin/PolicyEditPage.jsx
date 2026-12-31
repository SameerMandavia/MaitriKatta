import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import ConsentBox from '../components/ConsentBox.jsx';
import Field from '../components/Field.jsx';
import PageMeta from '../components/PageMeta.jsx';
import PolicyText from '../components/PolicyText.jsx';
import { useForm } from '../hooks/useForm.js';
import { useRequest } from '../hooks/useRequest.js';
import { useUnsaved } from '../hooks/useUnsaved.js';
import { api } from '../lib/api.js';
import { CARD } from './buttons.js';
import OneThing from './OneThing.jsx';
import { BackLink } from './parts.jsx';
import { SaveBar } from './SettingsFrame.jsx';
import Top from './Top.jsx';

function PolicyEditor({ policy }) {
  const [first] = useState({ title: policy.title, content: policy.content, needsReview: policy.needsReview });
  const [savedValues, setSavedValues] = useState(first);
  const { values, formRef, showErrors, field, checkbox } = useForm(first);
  const { busy, failure, run } = useRequest(showErrors);
  const dirty = Object.keys(first).some((name) => values[name] !== savedValues[name]);
  useUnsaved(dirty);
  const submit = async (event) => {
    event.preventDefault();
    const ok = showErrors({
      ...(!values.title.trim() && { title: 'Enter a title.' }),
      ...(!values.content.trim() && { content: 'Enter the page text.' }),
    });
    if (ok && (await run(() => api.put(`/api/admin/policies/${policy.slug}`, values)))) setSavedValues({ ...values });
  };
  return (
    <>
      <PageMeta title={policy.title} description="One policy page." />
      <Top
        back={<BackLink to="/admin/settings/policies">Back to the policy pages</BackLink>}
        title={values.title.trim() || policy.title}
        text={<p><Link to={`/policies/${policy.slug}`} target="_blank" className="font-bold underline underline-offset-4">Open the page as customers see it</Link></p>}
      >
        <div className="grid items-start gap-5 lg:grid-cols-2">
          <form ref={formRef} noValidate onSubmit={submit} className={`${CARD} grid gap-5 p-5 sm:p-6`}>
            <Field label="Title" maxLength={150} {...field('title')} />
            <Field label="Text" hint="Start a line with ## for a heading, or with - for a list. Leave an empty line between paragraphs." as="textarea" rows={22} maxLength={50000} {...field('content')} />
            <ConsentBox {...checkbox('needsReview')}>This page still needs checking</ConsentBox>
            <SaveBar dirty={dirty} busy={busy} failure={failure} saved={savedValues !== first} />
          </form>
          <section aria-labelledby="preview" className={`${CARD} min-w-0 p-5 break-words sm:p-6`}>
            <h2 id="preview" className="text-2xl leading-tight font-extrabold">Preview</h2>
            <PolicyText>{values.content}</PolicyText>
          </section>
        </div>
      </Top>
    </>
  );
}

export default function PolicyEditPage() {
  const { slug } = useParams();
  return (
    <OneThing key={slug} path={`/api/policies/${encodeURIComponent(slug)}`} back="/admin/settings/policies" backLabel="Back to the policy pages">
      {(policy) => <PolicyEditor policy={policy} />}
    </OneThing>
  );
}
