import Field from '../components/Field.jsx';
import { Panel, SaveBar, SettingsPage } from './SettingsFrame.jsx';
import { useSettingsForm } from './useSettingsForm.js';

const FIELDS = {
  announcementText: 'text',
  restaurantName: 'text',
  restaurantPhone: 'text',
  restaurantAddress: 'text',
  restaurantLatitude: 'location',
  fssaiNumber: 'text',
  gstin: 'text',
  instagramUrl: 'text',
  facebookUrl: 'text',
};

function RestaurantForm({ settings }) {
  const { values, formRef, field, submit, bar } = useSettingsForm(settings, FIELDS);
  return (
        <form ref={formRef} noValidate onSubmit={submit} className="max-w-5xl">
          <div className="grid gap-5">
          {!values.restaurantLatitude.trim() && <p className="rounded-3xl bg-apricot px-5 py-3 font-semibold text-coal">Customers cannot order yet: the location below is empty.</p>}
          <Panel title="On the website">
          <Field label="Announcement at the top of the website" hint="Leave it empty to show none." maxLength={200} {...field('announcementText')} />
          </Panel>
          <Panel title="Where and who">
          <div className="grid items-start gap-5 sm:grid-cols-2">
            <Field label="Restaurant name" maxLength={100} {...field('restaurantName')} />
            <Field label="Phone number" type="tel" maxLength={20} {...field('restaurantPhone')} />
            <Field label="Address" as="textarea" rows={3} maxLength={300} {...field('restaurantAddress')} />
            <Field
              label="Location on the map"
              hint="Delivery fees are measured from here. In Google Maps, right-click your restaurant and click the two numbers to copy them."
              maxLength={60}
              {...field('restaurantLatitude')}
            />
          </div>
          </Panel>
          <Panel title="Numbers and links">
          <div className="grid items-start gap-5 sm:grid-cols-2">
            <Field label="FSSAI licence number" hint="14 digits." inputMode="numeric" maxLength={20} {...field('fssaiNumber')} />
            <Field label="GSTIN" hint="Leave it empty if you have none." autoCapitalize="characters" maxLength={20} {...field('gstin')} />
            <Field label="Instagram link" type="url" maxLength={300} {...field('instagramUrl')} />
            <Field label="Facebook link" type="url" maxLength={300} {...field('facebookUrl')} />
          </div>
          </Panel>
          </div>
          <SaveBar {...bar} />
        </form>
  );
}

export default function RestaurantPage() {
  return <SettingsPage title="Restaurant" form={RestaurantForm} />;
}
