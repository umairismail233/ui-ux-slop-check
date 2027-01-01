"""Do the numbers that ui-check measures on a picture agree with designers?

The votes: TASTE (Zhu and others, 2026, MIT licence), https://huggingface.co/datasets/purvanshi/TASTE
Ten designers compared AI-made posts, flyers, cards and posters two by two, five of them for each pair.
The numbers of each picture: designer-votes.csv, measured by us at 390 px wide.

    curl -LO https://huggingface.co/datasets/purvanshi/TASTE/resolve/main/rankings.parquet
    pip install pyarrow
    python designer-votes.py rankings.parquet
"""
import csv, itertools, os, random, sys
from collections import defaultdict
import pyarrow.parquet as pq

here = os.path.dirname(os.path.abspath(__file__))
seen = {int(r['asset_id']): {k: float(v) for k, v in r.items() if k != 'asset_id'} for r in csv.DictReader(open(os.path.join(here, 'designer-votes.csv')))}
ranks = defaultdict(lambda: defaultdict(dict))
for r in pq.read_table(sys.argv[1]).to_pylist():
    ranks[r['track'], r['dimension'], r['prompt_id']][r['evaluator_id']][r['asset_id']] = r['rank']

pairs = []  # question, prompt, first, second, did the first win, share of the majority
for (track, question, prompt), voters in ranks.items():
    for a, b in itertools.combinations(sorted({x for v in voters.values() for x in v}), 2):
        votes = [v[a] < v[b] for v in voters.values() if a in v and b in v]
        if len(votes) >= 5 and 2 * sum(votes) != len(votes) and a in seen and b in seen:
            pairs.append((track + ' ' + question, (track, prompt), a, b, 2 * sum(votes) > len(votes), max(sum(votes), len(votes) - sum(votes)) / len(votes)))


def share(rows):
    """Share of wins, and the range in which it lies 95 times of 100 when the prompts are drawn again."""
    by = defaultdict(list)
    for prompt, win in rows:
        by[prompt].append(win)
    groups, dice, again = [(sum(v), len(v)) for v in by.values()], random.Random(1), []
    for _ in range(1000):
        draw = [dice.choice(groups) for _ in groups]
        again.append(sum(s for s, _ in draw) / sum(n for _, n in draw))
    again.sort()
    return f'{sum(w for _, w in rows) / len(rows):.0%}  ({again[25]:.0%} to {again[974]:.0%})'


print(len(pairs), 'pairs of', len(seen), 'pictures. 50% is a coin.')
clear = [p for p in pairs if p[5] >= 0.8]
for name, rows in [('all questions, every pair', pairs)] + [(q + ', four of five agree', [p for p in clear if p[0] == q]) for q in ('aesthetics preference', 'aesthetics visual_hierarchy', 'aesthetics typography', 'aesthetics color_harmony')]:
    print(f'\n{name}: {len(rows)} pairs. The picture with more of it won')
    for key in next(iter(seen.values())):
        print(f'  {key:10}', share([(p, 0.5 if seen[a][key] == seen[b][key] else float((seen[a][key] > seen[b][key]) == first)) for _, p, a, b, first, _ in rows]))
full = [(p, float((seen[a]['calm'] <= 0.25) == first)) for q, p, a, b, first, _ in clear if q == 'aesthetics visual_hierarchy' and (seen[a]['calm'] <= 0.25) != (seen[b]['calm'] <= 0.25)]
print(f'\nvisual hierarchy: a picture with a quarter calm or less against a calmer one won {share(full)} of {len(full)}')
