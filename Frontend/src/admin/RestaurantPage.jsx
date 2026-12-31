import Field from '../components/Field.jsx';
import { Body } from './Band.jsx';
import { SaveBar, SettingsBand, SettingsPage } from './SettingsFrame.jsx';
import { useSettingsForm } from './useSettingsForm.js';

const PINK = { bg: '#f7a3b5', ink: '#5a0c26' };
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
    <>
      <SettingsBand title={values.restaurantName.trim() || 'Restaurant'} theme={PINK}>
        {!values.restaurantLatitude.trim() && <p className="mt-4 w-fit rounded-2xl bg-white px-4 py-2 font-semibold text-chilli">Customers cannot order yet: the location below is empty.</p>}
      </SettingsBand>
      <Body>
        <form ref={formRef} noValidate onSubmit={submit} className="max-w-5xl">
          <Field label="Announcement at the top of the website" hint="Leave it empty to show none." maxLength={200} {...field('announcementText')} />
          <h2 className="mt-12 mb-4 text-4xl leading-none font-extrabold">Where and who</h2>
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
          <h2 className="mt-12 mb-4 text-4xl leading-none font-extrabold">Numbers and links</h2>
          <div className="grid items-start gap-5 sm:grid-cols-2">
            <Field label="FSSAI licence number" hint="14 digits." inputMode="numeric" maxLength={20} {...field('fssaiNumber')} />
            <Field label="GSTIN" hint="Leave it empty if you have none." autoCapitalize="characters" maxLength={20} {...field('gstin')} />
            <Field label="Instagram link" type="url" maxLength={300} {...field('instagramUrl')} />
            <Field label="Facebook link" type="url" maxLength={300} {...field('facebookUrl')} />
          </div>
          <SaveBar {...bar} />
        </form>
      </Body>
    </>
  );
}

export default function RestaurantPage() {
  return <SettingsPage title="Restaurant" form={RestaurantForm} />;
}
