import { useState } from 'react';
import { post, uid } from '../api.ts';
import { dt, Field, FormModal, Num, useSession } from '../ui.tsx';

export interface Fix { kind: 'entry' | 'expense' | 'withdrawal' | 'cost'; target: number; label: string; current: number; hint?: string }

/** Replaces an amount typed wrong. Only the administrator sees the button. */
export function Correct({ kind, target, label, current, hint, onClose }: Fix & { onClose: () => void }) {
  const { toast } = useSession();
  const [amount, setAmount] = useState<number | null>(null);
  const [reason, setReason] = useState('');
  const cancels = amount === 0 && kind !== 'cost';
  return <FormModal title="Corriger un montant" action={cancels ? "Annuler l'opération" : 'Enregistrer la correction'} disabled={amount == null || amount === current || reason.trim().length < 3} onClose={onClose}
    onSubmit={async () => { await post('/corrections', { id: uid(), kind, target, amount, reason }); toast('Correction enregistrée'); onClose(); }}>
    <p className="wide">{label}<br /><b>{dt(current)}</b></p>
    <Field label="Montant juste" hint={kind === 'cost' ? undefined : "0 annule l'opération"}><Num money autoFocus value={amount} onChange={setAmount} /></Field>
    <Field label="Motif"><input required minLength={3} value={reason} onChange={e => setReason(e.target.value)} /></Field>
    <p className="sub wide">{hint ?? 'Le compte et la caisse concernée sont corrigés ensemble.'} Le journal garde les deux montants et le motif.</p>
  </FormModal>;
}
