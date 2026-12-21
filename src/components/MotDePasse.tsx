import { useRef, useState, type FormEvent } from 'react';
import { t } from '../i18n';
import { ouvrirProprio } from '../lib/actions';
import { fermerDialogue } from '../lib/store';
import { motDePasseJuste } from '../lib/verrou';
import { IcoOeil } from './Icones';

// Le contenu du dialogue « Mode propriétaire » : un champ, un message si c'est faux.
export function FormulaireMotDePasse() {
  const [saisie, setSaisie] = useState('');
  const [visible, setVisible] = useState(false);
  const [enCours, setEnCours] = useState(false);
  const [refus, setRefus] = useState(0);
  const champ = useRef<HTMLDivElement>(null);
  const entree = useRef<HTMLInputElement>(null);
  const valider = async (e: FormEvent) => {
    e.preventDefault();
    if (!saisie.trim() || enCours) return;
    setEnCours(true);
    const juste = await motDePasseJuste(saisie).catch(() => false);
    setEnCours(false);
    if (juste) {
      fermerDialogue();
      ouvrirProprio();
    } else {
      setRefus((n) => n + 1);
      setSaisie('');
      // Le champ reste le même, pour que le clavier du téléphone ne se ferme pas.
      entree.current?.focus();
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        champ.current?.animate({ transform: ['none', 'translateX(-7px)', 'translateX(7px)', 'translateX(-7px)', 'translateX(7px)', 'none'] }, 360);
      }
    }
  };
  return (
    <form className="formulaire-mdp" onSubmit={valider}>
      <p id="mdp-aide">{t('proprio.motDePasseTexte')}</p>
      <div className={refus && !saisie ? 'champ champ-refus' : 'champ'} ref={champ}>
        <input
          id="mdp"
          ref={entree}
          data-focus
          autoFocus
          type={visible ? 'text' : 'password'}
          value={saisie}
          placeholder={t('proprio.motDePasse')}
          aria-label={t('proprio.motDePasse')}
          aria-describedby={refus ? 'mdp-refus' : 'mdp-aide'}
          aria-invalid={refus > 0}
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="go"
          onChange={(e) => setSaisie(e.target.value)}
        />
        <button type="button" className="bouton-icone" aria-pressed={visible} aria-label={t(visible ? 'proprio.cacher' : 'proprio.montrer')} onClick={() => setVisible(!visible)}>
          <IcoOeil barre={visible} />
        </button>
      </div>
      <p id="mdp-refus" className="mdp-refus" role="alert">
        {refus > 0 && !saisie ? t('proprio.motDePasseFaux') : ''}
      </p>
      <div className="dialogue-actions">
        <button type="button" className="bouton bouton-doux" onClick={fermerDialogue}>
          {t('commun.annuler')}
        </button>
        <button type="submit" className="bouton bouton-principal" disabled={!saisie.trim() || enCours}>
          {t(enCours ? 'proprio.verification' : 'proprio.ouvrir')}
        </button>
      </div>
    </form>
  );
}
