#!/usr/bin/env bash
# Casts Devastation Arrow with a bow at a still Hill Troll and records which debuffs the game applies, then the troll's
# behaviour and active status effects while the debuff lasts. The skill's description says nearby enemies flee in
# terror. The devastation-arrow-slows-instead-of-terror entry in issues/known-issues.json holds while the run shows
# Apply Slow Debuff, no Terror call and the troll not in Flee (2).
# Run it inside `nix develop` with the lab launched on a new save, after `begin devastation-arrow`.
set -euo pipefail
here=$(dirname "$0")
lab() { timeout 180 bun "$here/../lab.mjs" "$@"; }
bow=/Game/BloodlinesAlpha/Interactables/Weapons/Bows/YewShortbow1.YewShortbow1_C
manager=/Game/AIBehaviorToolkit/Blueprints/EnemyStatusEffectManager.EnemyStatusEffectManager_C
cast=$(jq -nc --arg m "$manager" '{
  skill: "/Game/UltimateSkillSystem/SkillSystemSkill/Skill_DevistationArrow.Skill_DevistationArrow_C",
  enemy: "/Game/AIBehaviorToolkit/Blueprints/HillTroll.HillTroll_C", distance: 400, pitch: -8, seconds: 4,
  watch: [($m + ":Apply Slow Debuff"), ($m + ":Apply Terror Debuff"), ($m + ":Begin Terror"),
    ($m + ":Radial Terror Effect")]}')

lab close-tutorials
lab eval "$here/placed-pickups.lua" '{"open":"/Game/Cities/HarbingerStronghold/HarbingerStronghold_Improved"}' >/dev/null
# The level is open once the player is back, which the first call that succeeds shows. It also gives the player the
# skill, which often does not fire when cast in the call that adds it.
for _ in $(seq 30); do
  sleep 2
  lab eval "$here/skill-damage.lua" "$(jq -c '. + {action: "inspect"}' <<<"$cast")" >/dev/null 2>&1 && break
done
# The skill needs a bow in hand.
lab give "{\"items\":[\"$bow\"]}"
lab open-sheet '{"refresh":true}'
lab equip "{\"item\":\"$bow\"}"
lab press '{"widget":"CharacterSheet_C","button":"WBP_CloseButton"}' >/dev/null
sleep 2
lab eval "$here/skill-damage.lua" "$cast"
lab eval "$here/creature-state.lua" '{"class":"HillTroll_C"}'
