import { useSelector } from 'react-redux';

export default function WhatsAppButton() {
  const whatsapp = useSelector((state) => state.ui.siteSettings.whatsapp);
  const companyName = useSelector((state) => state.ui.siteSettings.companyName);
  const cleanNumber = (whatsapp || '923005550194').replace(/[^\d]/g, '');
  const message = encodeURIComponent(
    `Hello ${companyName}! I would like to inquire about your ceramic collections.`
  );

  return (
    <a
      href={`https://wa.me/${cleanNumber}?text=${message}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp"
      title={`Message ${companyName} on WhatsApp`}
      className="fixed bottom-4 right-4 z-40 flex h-11 items-center gap-2 rounded-full bg-[#15803D] px-4 text-xs font-semibold text-oatmeal-light shadow-lg ring-2 ring-oatmeal-light transition hover:-translate-y-0.5 hover:bg-[#166534] sm:bottom-5 sm:right-5 sm:text-sm"
    >
      <svg className="h-4 w-4 fill-current sm:h-5 sm:w-5" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.766.469 3.484 1.344 5l-1.406 5.156 5.281-1.375c1.469.797 3.109 1.219 4.75 1.219 5.516 0 9.969-4.453 9.969-9.969S17.547 2 12.031 2zm5.813 14.125c-.25.703-1.438 1.344-2 1.422-.531.078-1.203.109-1.938-.125-.453-.141-1.031-.344-1.766-.656-3.094-1.328-5.109-4.453-5.266-4.656-.156-.203-1.266-1.688-1.266-3.219 0-1.531.797-2.281 1.078-2.594.281-.313.609-.391.813-.391.203 0 .406 0 .594.016.188.016.438-.078.688.531.25.609.859 2.094.938 2.25.078.156.125.344.031.547-.094.203-.141.328-.297.5-.156.172-.313.391-.453.516-.156.141-.313.297-.141.594.172.297.766 1.266 1.641 2.047 1.125 1 2.078 1.313 2.375 1.469.297.156.469.125.641-.078.172-.203.75-.875.953-1.172.203-.297.406-.25.672-.156.266.094 1.719.813 2.016.953.297.141.484.219.563.344.078.125.078.734-.172 1.438z" />
      </svg>
      <span className="hidden sm:inline">WhatsApp</span>
    </a>
  );
}
