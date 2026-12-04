# retired: Dream bridge

`dream-adapter.ts` and its spec were retired on 2026-12-03 together with the Evolution
Dream-Session engine. `createManualDreamCoordinator` called
`evolution /dream/request`; that route no longer exists, and `src/index.ts` now always
builds the native planner coordinator. The files are kept here for rollback only —
restore them from `backup/pre-native-switch-20261203` (and re-add the Evolution route)
before reviving. Historical Dream data stays under `$DSH_HOME/evolution/dream/`.
