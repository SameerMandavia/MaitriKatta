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
import { YELLOW } from '../lib/colours.js';
import { Band, Body } from './Band.jsx';
import OneThing from './OneThing.jsx';
import { BackLink, Title } from './parts.jsx';
import { SaveBar } from './SettingsFrame.jsx';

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
      <Band theme={YELLOW}>
        <BackLink to="/admin/settings/policies">Back to the policy pages</BackLink>
        <Title>{values.title.trim() || policy.title}</Title>
        <p className="mt-3"><Link to={`/policies/${policy.slug}`} target="_blank" className="font-bold underline underline-offset-4">Open the page as customers see it</Link></p>
      </Band>
      <Body>
        <div className="grid items-start gap-10 lg:grid-cols-2 lg:gap-14">
          <form ref={formRef} noValidate onSubmit={submit} className="grid gap-5">
            <Field label="Title" maxLength={150} {...field('title')} />
            <Field label="Text" hint="Start a line with ## for a heading, or with - for a list. Leave an empty line between paragraphs." as="textarea" rows={22} maxLength={50000} {...field('content')} />
            <ConsentBox {...checkbox('needsReview')}>This page still needs checking</ConsentBox>
            <SaveBar dirty={dirty} busy={busy} failure={failure} saved={savedValues !== first} />
          </form>
          <section aria-labelledby="preview" className="min-w-0 break-words">
            <h2 id="preview" className="text-3xl leading-none font-extrabold">Preview</h2>
            <PolicyText>{values.content}</PolicyText>
          </section>
        </div>
      </Body>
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
