import { fail, need, type Ctx } from './db.ts';

export const PAPERS = ['ticket', 'invoice'] as const;
export type Paper = (typeof PAPERS)[number];
export interface PrintJob { saleId: string; paper: Paper; by: string }

const WAIT = 8000;       // shorter than the 12 s after which the browser gives up on a request
const ALIVE = 20_000;    // a print page asks again at once, so a longer silence means it is closed or busy
const KEEP = 3600_000;   // a ticket asked for before the lunch break must not come out the next morning

/**
 * Documents asked for by phones, waiting for the PC that has the printer.
 * Kept in memory: after a restart, the ticket is printed again from the sale.
 */
export class PrintQueue {
  private jobs: (PrintJob & { at: number })[] = [];
  private waiting = new Set<{ papers: Paper[]; give: (job: PrintJob | null) => void }>();
  private seen: Partial<Record<Paper, number>> = {};

  /** `ready` tells the phone whether a print page is open for this paper. */
  add(ctx: Ctx, saleId: string, paper: Paper) {
    need(ctx, 'sales.sell');
    const sale = ctx.db.get('SELECT doc_type FROM sales WHERE id = ?', saleId) ?? fail('Vente introuvable.', 'not_found', 404);
    if (paper === 'invoice' && sale.doc_type !== 'invoice') fail("Cette vente n'a pas de facture.");
    const job = { saleId, paper, by: ctx.user.name };
    const free = [...this.waiting].find(w => w.papers.includes(paper));
    if (free) { for (const p of free.papers) this.seen[p] = Date.now(); free.give(job); return { ready: true }; }
    this.jobs = [...this.jobs.slice(-99), { ...job, at: Date.now() }];
    return { ready: Date.now() - (this.seen[paper] ?? 0) < ALIVE };
  }

  /** Answers as soon as there is something to print, or with nothing after a few seconds. */
  next(ctx: Ctx, papers: Paper[], onClose: (stop: () => void) => void, wait = WAIT): Promise<PrintJob | null> {
    need(ctx, 'sales.sell');
    const touch = () => { for (const p of papers) this.seen[p] = Date.now(); };
    touch();
    this.jobs = this.jobs.filter(j => Date.now() - j.at < KEEP);
    const i = this.jobs.findIndex(j => papers.includes(j.paper));
    if (i >= 0) { const { at: _, ...job } = this.jobs.splice(i, 1)[0]!; return Promise.resolve(job); }
    return new Promise(done => {
      const w = { papers, give: (job: PrintJob | null) => { clearTimeout(timer); this.waiting.delete(w); done(job); } };
      const timer = setTimeout(() => { touch(); w.give(null); }, wait);
      this.waiting.add(w);
      onClose(() => w.give(null));
    });
  }

  stop() { for (const w of this.waiting) w.give(null); }
}
