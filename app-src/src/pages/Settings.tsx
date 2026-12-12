import { useEffect, useRef, useState } from 'react';
import { Lock, ScanFace, Download, Upload, Trash2, Timer, User, ShieldCheck, Images } from 'lucide-react';
import { actions, exportJson, getData, importJson, useData } from '../lib/store';
import { biometricAvailable, hashPin, registerBiometric } from '../lib/lock';
import { downloadPhoto, getPhoto } from '../lib/photos';
import { Button, List, Page, Row, Section, Sheet, Toggle, confirm, inputCls, toast } from '../components/ui';
import { lockNow } from '../components/shared';

export function Settings() {
  const d = useData();
  const s = d.settings;
  const [pinSheet, setPinSheet] = useState(false);
  const [pin, setPin] = useState('');
  const [pin2, setPin2] = useState('');
  const [bioOk, setBioOk] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  useEffect(() => { biometricAvailable().then(setBioOk); }, []);

  async function savePin() {
    if (!/^\d{4}$/.test(pin)) return toast('Le code doit avoir 4 chiffres', 'error');
    if (pin !== pin2) return toast('Les deux codes ne correspondent pas', 'error');
    const { hash, salt } = await hashPin(pin);
    actions.setSettings({ lockEnabled: true, pinHash: hash, pinSalt: salt });
    setPinSheet(false); setPin(''); setPin2('');
    toast('Code enregistré');
  }

  async function toggleLock(on: boolean) {
    if (on) { setPinSheet(true); return; }
    if (await confirm({ title: 'Désactiver le verrouillage ?', message: 'Tes photos seront visibles sans code.', confirmLabel: 'Désactiver' })) {
      actions.setSettings({ lockEnabled: false, pinHash: null, pinSalt: null, credentialId: null });
    }
  }

  async function toggleBio(on: boolean) {
    if (!on) { actions.setSettings({ credentialId: null }); return; }
    try {
      const id = await registerBiometric(s.name);
      if (id) { actions.setSettings({ credentialId: id }); toast('Face ID activé'); }
    } catch { toast("Face ID n'a pas pu être activé", 'error'); }
  }

  function exportData() {
    const blob = new Blob([exportJson()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `fitlab-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    toast('Données exportées');
  }

  async function exportPhotos() {
    const photos = getData().photos;
    if (!photos.length) return toast('Aucune photo à enregistrer', 'error');
    try {
      const files: File[] = [];
      for (const p of photos) {
        const b = await getPhoto(p.id);
        if (b) files.push(new File([b.full], `fitlab-${new Date(p.takenAt).toISOString().slice(0, 10)}-${p.id.slice(0, 4)}.jpg`, { type: 'image/jpeg' }));
      }
      const nav = navigator as Navigator & { canShare?: (x: { files: File[] }) => boolean };
      if (nav.canShare?.({ files })) await navigator.share({ files });
      else for (const p of photos) await downloadPhoto(p.id, `fitlab-${p.id.slice(0, 6)}`);
    } catch (e) { if ((e as Error).name !== 'AbortError') toast("L'enregistrement a échoué", 'error'); }
  }

  async function importData(f?: File) {
    if (!f) return;
    if (!(await confirm({ title: 'Remplacer tes données ?', message: 'Séances, mesures et réglages seront remplacés par la sauvegarde. Les photos de cet appareil restent.', confirmLabel: 'Importer' }))) return;
    try { importJson(await f.text()); toast('Sauvegarde importée'); } catch { toast('Fichier non reconnu', 'error'); }
  }

  async function wipe() {
    if (await confirm({ title: 'Tout supprimer définitivement ?', message: 'Séances, mesures et toutes les photos seront effacées de cet appareil. Action irréversible.', confirmLabel: 'Tout supprimer', destructive: true })) {
      await actions.resetAll(); toast('Toutes les données ont été supprimées');
    }
  }

  return (
    <Page title="Réglages" backLabel="Aujourd'hui">
      <Section title="Profil">
        <div className="flex items-center gap-3 rounded-[18px] bg-surface px-4 py-2">
          <User size={20} className="text-label-2" />
          <input className="h-11 flex-1 bg-transparent t-body outline-none placeholder:text-label-3" placeholder="Ton prénom" defaultValue={s.name}
            onBlur={e => actions.setSettings({ name: e.target.value.trim() })} />
        </div>
      </Section>

      <Section title="Entraînement" footer="Le minuteur démarre automatiquement quand tu valides une série. 0 = désactivé.">
        <List>
          <Row icon={<Timer size={16} />} title="Temps de repos">
            <div className="flex items-center gap-2">
              <button onClick={() => actions.setSettings({ restSeconds: Math.max(0, s.restSeconds - 15) })} className="press h-8 w-8 rounded-full bg-fill t-headline">−</button>
              <span className="w-14 text-center t-body tabular">{Math.floor(s.restSeconds / 60)}:{String(s.restSeconds % 60).padStart(2, '0')}</span>
              <button onClick={() => actions.setSettings({ restSeconds: Math.min(600, s.restSeconds + 15) })} className="press h-8 w-8 rounded-full bg-fill t-headline">+</button>
            </div>
          </Row>
        </List>
      </Section>

      <Section title="Confidentialité" footer="Tes photos sont privées par défaut : enregistrées uniquement sur cet appareil, jamais publiées, jamais partagées sans ton action, et jamais utilisées pour entraîner une IA.">
        <List>
          <Row icon={<Lock size={16} />} iconBg="bg-[#636366]" title="Verrouiller l'espace photos" subtitle={s.lockEnabled ? 'Code à 4 chiffres' : undefined}>
            <Toggle checked={s.lockEnabled} onChange={toggleLock} label="Verrouiller l'espace photos" />
          </Row>
          {s.lockEnabled && bioOk && (
            <Row icon={<ScanFace size={16} />} iconBg="bg-green" title="Face ID / Touch ID">
              <Toggle checked={!!s.credentialId} onChange={toggleBio} label="Face ID" />
            </Row>
          )}
          {s.lockEnabled && <Row icon={<ShieldCheck size={16} />} iconBg="bg-[#636366]" title="Verrouiller maintenant" onClick={() => { lockNow(); toast('Espace photos verrouillé'); }} />}
        </List>
      </Section>

      <Section title="Mes données" footer="Les photos ne sont pas incluses dans l'export des données : enregistre-les séparément.">
        <List>
          <Row icon={<Download size={16} />} iconBg="bg-[#5e6ad2]" title="Exporter mes données" onClick={exportData} chevron />
          <Row icon={<Images size={16} />} iconBg="bg-[#5e6ad2]" title="Enregistrer toutes mes photos" subtitle={`${d.photos.length} photo${d.photos.length > 1 ? 's' : ''}`} onClick={exportPhotos} chevron />
          <Row icon={<Upload size={16} />} iconBg="bg-[#5e6ad2]" title="Importer une sauvegarde" onClick={() => fileRef.current?.click()} chevron />
        </List>
        <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={e => { importData(e.target.files?.[0]); e.target.value = ''; }} />
      </Section>

      <Button variant="destructive" className="w-full" onClick={wipe}><Trash2 size={18} /> Tout supprimer</Button>
      <p className="mt-6 text-center t-foot text-label-3">Fit Lab · données stockées sur cet appareil</p>

      <Sheet open={pinSheet} onClose={() => setPinSheet(false)} title="Choisir un code" action={savePin} actionLabel="OK" actionDisabled={pin.length !== 4 || pin2.length !== 4}>
        <p className="mb-4 t-sub text-label-2">Ce code protège l'accès à tes photos dans Fit Lab.</p>
        <input className={`${inputCls} mb-3 text-center tracking-[.6em]`} inputMode="numeric" maxLength={4} type="password" placeholder="Code" value={pin} onChange={e => setPin(e.target.value.replace(/\D/g, ''))} autoFocus />
        <input className={`${inputCls} text-center tracking-[.6em]`} inputMode="numeric" maxLength={4} type="password" placeholder="Confirmer" value={pin2} onChange={e => setPin2(e.target.value.replace(/\D/g, ''))} />
      </Sheet>
    </Page>
  );
}
