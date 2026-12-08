import { Download, Upload } from 'lucide-react';
import { FLOOR_COLORS, TEAM_COLORS, useSettings } from '../state/settings';
import { Sheet, Switch } from '../ui/common';
import { exportAll, importAll } from '../state/db';
import { pickTextFile, saveBackup } from '../share';
import { toast } from '../state/toast';
import { exportTeams, importTeams } from '../team/teamDb';

export function SettingsSheet({ open, onClose, onRestored }: { open: boolean; onClose: () => void; onRestored: () => void }) {
  const s = useSettings();
  return (
    <Sheet open={open} onClose={onClose} wide>
      <h3 className="display">Réglages</h3>
      <p className="sub">Couleurs, surface et sauvegarde.</p>

      <div className="field">
        <span className="label">Nos couleurs</span>
        <div className="row wrap">
          {TEAM_COLORS.map((c) => (
            <button key={c} className={'swatch' + (s.homeColor === c ? ' on' : '')} style={{ background: c, width: 38, height: 38 }} onClick={() => s.set({ homeColor: c, homeAccent: '', homeColorsFrom: '' })} aria-label={c} />
          ))}
        </div>
      </div>
      <div className="field">
        <span className="label">Couleurs de l’adversaire</span>
        <div className="row wrap">
          {TEAM_COLORS.map((c) => (
            <button key={c} className={'swatch' + (s.awayColor === c ? ' on' : '')} style={{ background: c, width: 38, height: 38 }} onClick={() => s.set({ awayColor: c, awayAccent: '' })} aria-label={c} />
          ))}
        </div>
      </div>
      <div className="field">
        <span className="label">Couleur de la surface</span>
        <div className="seg">
          {FLOOR_COLORS.map((f) => (
            <button key={f.id} className={s.floorColor === f.id ? 'on' : ''} onClick={() => s.set({ floorColor: f.id })}>
              <span className="swatch" style={{ background: f.id, width: 22, height: 22 }} />
              <small>{f.label}</small>
            </button>
          ))}
        </div>
      </div>
      <div className="field">
        <span className="label">Thème</span>
        <div className="seg">
          {(
            [
              ['auto', 'Automatique', 'comme le téléphone'],
              ['sombre', 'Sombre', 'le soir, à l’intérieur'],
              ['clair', 'Clair', 'dehors, au soleil'],
            ] as const
          ).map(([id, label, sub]) => (
            <button key={id} className={s.theme === id ? 'on' : ''} onClick={() => s.set({ theme: id })}>
              {label}
              <small>{sub}</small>
            </button>
          ))}
        </div>
      </div>
      <div className="field">
        <span className="label">Style de surface</span>
        <div className="seg">
          <button className={s.rinkStyle === 'hbll' ? 'on' : ''} onClick={() => s.set({ rinkStyle: 'hbll' })}>
            HBLL
            <small>lignes jaunes, tuiles</small>
          </button>
          <button className={s.rinkStyle === 'classique' ? 'on' : ''} onClick={() => s.set({ rinkStyle: 'classique' })}>
            Classique
            <small>sans lignes de zone</small>
          </button>
        </div>
      </div>
      <div className="field">
        <span className="label">Zone du gardien (nouveaux jeux)</span>
        <div className="seg">
          <button className={s.crease === 'rect' ? 'on' : ''} onClick={() => s.set({ crease: 'rect' })}>
            Rectangle
          </button>
          <button className={s.crease === 'half' ? 'on' : ''} onClick={() => s.set({ crease: 'half' })}>
            Demi-cercle
          </button>
        </div>
      </div>
      <div className="field">
        <span className="label">Barre d’outils (mode « modifier »)</span>
        <div className="seg">
          <button className={s.toolsSide === 'gauche' ? 'on' : ''} onClick={() => s.set({ toolsSide: 'gauche' })}>
            À gauche
          </button>
          <button className={s.toolsSide !== 'gauche' ? 'on' : ''} onClick={() => s.set({ toolsSide: 'droite' })}>
            À droite
          </button>
        </div>
      </div>
      <div className="toggle">
        Effets (traînées, « BUT! »)
        <Switch on={s.effects} onChange={(v) => s.set({ effects: v })} />
      </div>
      <div className="toggle">
        Vibrations
        <Switch on={s.haptics} onChange={(v) => s.set({ haptics: v })} />
      </div>
      <div className="toggle" style={{ marginBottom: 18 }}>
        Afficher les prénoms sur les jetons
        <Switch on={s.showNames} onChange={(v) => s.set({ showNames: v })} />
      </div>

      <div className="field">
        <span className="label">Sauvegarde</span>
        <p className="sub" style={{ margin: 0 }}>
          Tes jeux et ton équipe restent sur cet appareil. Fais une sauvegarde pour les garder en sécurité ou les passer sur une autre tablette.
        </p>
        <div className="row wrap">
          <button
            className="btn"
            onClick={async () => {
              try {
                const plays = JSON.parse(await exportAll());
                const teams = await exportTeams();
                const { where } = await saveBackup(JSON.stringify({ ...plays, teams }, null, 1));
                toast(where ? `Sauvegarde créée : ${where}` : 'Sauvegarde envoyée par partage', 'success');
              } catch {
                toast('Sauvegarde non enregistrée. Réessaie et envoie-la (Drive, courriel…).', 'error');
              }
            }}
          >
            <Download size={18} /> Sauvegarder
          </button>
          <button
            className="btn"
            onClick={async () => {
              const text = await pickTextFile();
              if (!text) return;
              try {
                const n = await importAll(text);
                const t = await importTeams(text);
                toast(`${n} jeu${n > 1 ? 'x' : ''}${t ? ` et ${t} équipe${t > 1 ? 's' : ''}` : ''} restauré${n + t > 1 ? 's' : ''}`, 'success');
                onRestored();
              } catch {
                toast('Ce fichier n’est pas une sauvegarde Coaching Board', 'error');
              }
            }}
          >
            <Upload size={18} /> Restaurer
          </button>
        </div>
      </div>
      <p className="sub" style={{ textAlign: 'center', marginTop: 20 }}>
        Coaching Board · fait pour le dek hockey · aucune pub, aucun compte
      </p>
    </Sheet>
  );
}
