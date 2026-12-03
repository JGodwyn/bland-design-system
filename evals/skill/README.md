# Skill evals

Prompts that check whether the agent skill makes an agent use Bland correctly (`evals.json`). They test correct use of Bland only: tokens, props, the brand tool, accessibility names. They never test how the result looks, which is the project designer's call.

They work with any agent that reads skills. Run them before a release that changes `skill/`, and when trying a new agent.

1. Make the app in `setup` (`evals.json`): a Vite + React 19 app with the packed `bland-ui` installed (`npm pack`, then install the tarball), its stylesheets imported in order, and `npx skills sync -y`.
2. For each eval, start a fresh agent session in a fresh copy of the app and give it the `prompt` as written.
3. Grade the result against each `expectations` line: pass or fail. Run the skill's own `checklist.md` searches on it too; a hit that the checklist calls a mistake fails the eval.
4. Note the agent, its model, the bland-ui version and the score in `EXECUTIONS.md`. Compare with a run without the skill installed to see what the skill adds.

When a line keeps failing, fix the skill (a clearer rule in `SKILL.md`, an example in `rules/`), not the eval. Add an eval when a project's agent gets something wrong that the skill should have prevented.
