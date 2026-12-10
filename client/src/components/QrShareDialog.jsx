import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import Modal from './Modal';
import { useToast } from './Toast';
import { CopyIcon, DownloadIcon, ShareIcon } from './Icons';
import { toVCard, vcardFileName } from '../utils/vcard';

const download = (href, name) => {
  const a = document.createElement('a');
  a.href = href;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
};

// Shows a QR code holding the contact's card. Scanning it with a phone camera offers "Add to contacts".
export default function QrShareDialog({ contact, open, onClose }) {
  const toast = useToast();
  const [qr, setQr] = useState('');
  const [error, setError] = useState('');

  const card = toVCard(contact); // no photo: a photo makes the QR code far too dense to scan
  const fileCard = toVCard(contact, { withPhoto: true });
  const canShareFiles = typeof navigator !== 'undefined' && !!navigator.canShare;

  useEffect(() => {
    if (!open) return;
    setError('');
    QRCode.toDataURL(card, { errorCorrectionLevel: 'M', margin: 2, width: 560, color: { dark: '#16213e', light: '#ffffff' } })
      .then(setQr)
      .catch(() => setError('This contact has too much information for a QR code. Share the card file instead.'));
  }, [open, card]);

  const saveQr = () => download(qr, vcardFileName(contact).replace('.vcf', '-qr.png'));
  const saveCard = () => {
    const url = URL.createObjectURL(new Blob([fileCard], { type: 'text/vcard' }));
    download(url, vcardFileName(contact));
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const shareCard = async () => {
    const file = new File([fileCard], vcardFileName(contact), { type: 'text/vcard' });
    try {
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: contact.name });
      else await navigator.share({ title: contact.name, text: `${contact.name}\n${contact.phone}${contact.email ? `\n${contact.email}` : ''}` });
    } catch (err) {
      if (err?.name !== 'AbortError') toast("Couldn't open sharing on this device");
    }
  };
  const copyText = async () => {
    const text = [contact.name, contact.phone, contact.email, contact.address].filter(Boolean).join('\n');
    try {
      await navigator.clipboard.writeText(text);
      toast('Contact details copied');
    } catch {
      toast("Couldn't copy");
    }
  };

  return (
    <Modal open={open} title={`Share ${contact.name}`} onClose={onClose}>
      <div className="qr-body">
        {error ? <p className="alert">{error}</p> : qr ? (
          <img src={qr} alt={`QR code with ${contact.name}'s contact card`} className="qr-image" />
        ) : (
          <div className="qr-image qr-loading" aria-hidden="true" />
        )}
        <p className="cell-muted qr-help">Point a phone camera at the code and tap <strong>Add to contacts</strong>.</p>
        <div className="qr-actions">
          <button className="btn btn-sm" onClick={saveQr} disabled={!qr}><DownloadIcon size={16} /> Save QR image</button>
          <button className="btn btn-sm" onClick={saveCard}><DownloadIcon size={16} /> Download card (.vcf)</button>
          {canShareFiles && <button className="btn btn-sm" onClick={shareCard}><ShareIcon size={16} /> Share</button>}
          <button className="btn btn-sm" onClick={copyText}><CopyIcon size={16} /> Copy details</button>
        </div>
      </div>
    </Modal>
  );
}
