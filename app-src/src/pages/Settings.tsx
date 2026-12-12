import { useRef } from 'react';
import { Download, Upload, Trash2, Timer, User, Flame, Footprints } from 'lucide-react';
import { actions, exportJson, importJson, useData } from '../lib/store';
import { fmtNumber } from '../lib/utils';
import { Button, List, Page, Row, Section, confirm, toast } from '../components/ui';

function Stepper({ value, onChange, step, min, max, format }: { value: number; onChange: (v: number) => void; step: number; min: number; max: number; format: (v: number) => string }) {
  return (
    <div className="flex items-center gap-2">
      <button onClick={() => onChange(Math.max(min, value - step))} className="press h-8 w-8 rounded-full bg-fill t-headline" aria-label="Moins">−</button>
      <span className="min-w-16 text-center t-body tabular">{format(value)}</span>
      <button onClick={() => onChange(Math.min(max, value + step))} className="press h-8 w-8 rounded-full bg-fill t-headline" aria-label="Plus">+</button>
    </div>
  );
}

export function Settings() {
  const d = useData();
  const s = d.settings;
  const fileRef = useRef<HTMLInputElement>(null);

  function exportData() {
    const blob = new Blob([exportJson()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `fitlab-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    toast('Données exportées');
  }
  async function importData(f?: File) {
    if (!f) return;
    if (!(await confirm({ title: 'Remplacer tes données ?', message: 'Séances, repas, pas et réglages seront remplacés par la sauvegarde.', confirmLabel: 'Importer' }))) return;
    try { importJson(await f.text()); toast('Sauvegarde importée'); } catch { toast('Fichier non reconnu', 'error'); }
  }
  async function wipe() {
    if (await confirm({ title: 'Tout supprimer définitivement ?', message: 'Séances, repas, pas et réglages seront effacés de cet appareil. Action irréversible.', confirmLabel: 'Tout supprimer', destructive: true })) {
      actions.resetAll(); toast('Toutes les données ont été supprimées');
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

      <Section title="Objectifs" footer="Les objectifs de protéines, glucides et lipides sont calculés à partir de l'objectif calorique (25 % / 50 % / 25 %).">
        <List>
          <Row icon={<Flame size={16} />} title="Calories">
            <Stepper value={s.calorieGoal} step={50} min={1000} max={6000} onChange={v => actions.setSettings({ calorieGoal: v })} format={v => fmtNumber(v)} />
          </Row>
          <Row icon={<Footprints size={16} />} title="Pas">
            <Stepper value={s.stepGoal} step={500} min={1000} max={40000} onChange={v => actions.setSettings({ stepGoal: v })} format={v => fmtNumber(v)} />
          </Row>
          <Row icon={<Timer size={16} />} title="Repos entre séries">
            <Stepper value={s.restSeconds} step={15} min={0} max={600} onChange={v => actions.setSettings({ restSeconds: v })} format={v => `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`} />
          </Row>
        </List>
      </Section>

      <Section title="Mes données" footer="Tes données restent sur cet appareil. La recherche de produits interroge Open Food Facts uniquement avec le mot cherché.">
        <List>
          <Row icon={<Download size={16} />} iconBg="bg-[#5e6ad2]" title="Exporter mes données" onClick={exportData} chevron />
          <Row icon={<Upload size={16} />} iconBg="bg-[#5e6ad2]" title="Importer une sauvegarde" onClick={() => fileRef.current?.click()} chevron />
        </List>
        <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={e => { importData(e.target.files?.[0]); e.target.value = ''; }} />
      </Section>

      <Button variant="destructive" className="w-full" onClick={wipe}><Trash2 size={18} /> Tout supprimer</Button>
      <p className="mt-6 text-center t-foot text-label-3">Fit Lab · données stockées sur cet appareil</p>
    </Page>
  );
}
