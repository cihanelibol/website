import { CONTACT } from "@/lib/site";
import AppIcon from "./AppIcon";

export default function StoreContactBar() {
  return (
    <section className="store-topbar" aria-label="Mağaza iletişim bilgileri">
      <div className="store-container">
        <div>
          <a href={CONTACT.mapsUrl} target="_blank" rel="noopener noreferrer">
            <AppIcon name="pin" size={16} /> Eminönü mağazası
          </a>
          <span><AppIcon name="clock" size={16} /> {CONTACT.hours}</span>
        </div>
        <div>
          <span className="store-contact-support">Uzman desteği</span>
          <a href={CONTACT.phoneHref}><AppIcon name="phone" size={16} /> {CONTACT.phone}</a>
          <a href={CONTACT.whatsappHref} target="_blank" rel="noopener noreferrer">
            <AppIcon name="message" size={16} /> WhatsApp
          </a>
        </div>
      </div>
    </section>
  );
}
