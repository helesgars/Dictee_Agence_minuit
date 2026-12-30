# usage : livrer.sh "message"
set -e; cd /home/claude/dictee_agence_minuit; [ "$(git rev-parse HEAD)" = "$(git ls-remote origin main | cut -f1)" ] || { echo "dépôt différent, arrêt"; exit 1; }
rm -rf voix data js css; (cd ../agence-minuit && tar cf - --exclude=LISEZMOI.md .) | tar xf -; cp ../outils/*.py ../outils/*.txt ../outils/*.sh ../outils/*.js outils/ 
rm -rf /tmp/pages/Dictee_Agence_minuit; mkdir -p /tmp/pages; cp -r . /tmp/pages/Dictee_Agence_minuit; rm -rf /tmp/pages/Dictee_Agence_minuit/.git; python3 /tmp/t_pages.py
git add -A; git commit -qm "$1"; git push origin main 2>&1 | tail -1; H=$(git rev-parse --short=7 HEAD)
for i in $(seq 1 16); do sleep 15; x=$(gh api repos/helesgars/Dictee_Agence_minuit/actions/runs --jq '.workflow_runs[0]|[.status,.conclusion,.head_sha[0:7]]|join(" ")'); echo "$x" | grep -q "completed.*$H" && break; done; echo "site : $x (attendu $H)"
