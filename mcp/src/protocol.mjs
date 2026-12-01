import {createHash,randomBytes} from 'node:crypto';
import * as z from 'zod/v4';
import {captureTools} from './capture-tools.mjs';

export const VERSION=1;
export const LIMITS=Object.freeze({body:128*1024,result:256*1024,queue:16,sessionHours:4,sessions:8,commandMs:30000});
export const digest=value=>createHash('sha256').update(value).digest('hex');
export const token=prefix=>prefix+randomBytes(32).toString('base64url');
export class BridgeError extends Error { constructor(code,message,status=400){super(message);this.code=code;this.status=status;} }
export const fail=(code,message,status=400)=>{throw new BridgeError(code,message,status);};
export const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export const bearer=request=>{const value=request.headers.get('authorization')||'';return /^Bearer [A-Za-z0-9_-]{20,200}$/.test(value)?value.slice(7):null;};
export const id=z.string().min(1).max(160).describe('Dex session-scoped identifier or handle.');
const ids=z.array(id).min(1).max(100).describe('One to 100 exact Dex instance IDs.');
const strings=z.array(z.string().min(1).max(200)).max(64);
const map=z.record(z.string().min(1).max(200),z.unknown());
const empty={};
const FIELD_DOCS={
 instanceId:'Exact Dex instance handle from tree, search, or selection.',
 instanceIds:'Exact Dex instance handles to target.',
 parentId:'Exact destination parent instance handle.',
 rootId:'Optional subtree root instance handle; defaults to DataModel.',
 leftId:'First instance handle to compare.',
 rightId:'Second instance handle to compare.',
 beforeId:'Baseline capture ID recorded earlier in this session.',
 afterId:'Follow-up capture ID or sequence cursor to compare/read after.',
 captureId:'Retained session capture ID.',
 recordingId:'Owned interaction or screen recording ID.',
 watchId:'Active watch subscription ID.',
 jobId:'Asynchronous session analysis job ID.',
 runId:'Owned Luau execution run ID.',
 callId:'Tracked remote or bindable invocation ID.',
 drawingId:'Session-owned Drawing overlay ID.',
 snapshotId:'Saved session camera snapshot ID.',
 className:'Exact Roblox ClassName to match, inspect, or instantiate.',
 name:'Object, capture, or filter name.',
 cursor:'Opaque pagination cursor from a prior response.',
 offset:'One-based item or byte pagination offset.',
 limit:'Maximum number of items to return in one page.',
 depth:'Maximum hierarchy traversal depth (1-8).',
 maxNodes:'Maximum hierarchy nodes visited before truncating.',
 maxScripts:'Maximum scripts inspected during a scan.',
 topClasses:'Maximum top class buckets returned.',
 properties:'Property names to read or typed Roblox property value map to write.',
 attributes:'Typed attribute map; use {type:"nil"} to delete an attribute.',
 tags:'CollectionService tag names.',
 mode:'Update mode controlling how values are applied.',
 operation:'Transform operation to perform (move, rotate, or scale).',
 value:'Transform delta or typed Roblox value.',
 space:'Coordinate frame (World or Local).',
 expectedIndex:'Exact undo/redo history index from dex_get_history.',
 expectedHead:'Exact history head revision ID from dex_get_history.',
 userId:'Target Roblox Player UserId; omit for LocalPlayer where optional.',
 position:'Typed Vector3 world position.',
 positions:'Array of typed Vector3 world positions to project.',
 coordinateSpace:'Screen pixel convention (screen with GUI inset, or viewport).',
 x:'Horizontal screen or viewport pixel coordinate.',
 y:'Vertical screen or viewport pixel coordinate.',
 includeCoreGui:'Whether to opt into CoreGui hit-testing.',
 includeAttributes:'Whether to include instance attributes in the output.',
 includeTags:'Whether to include CollectionService tags in the output.',
 includeBindables:'Whether to include BindableEvents and BindableFunctions.',
 includeSource:'Whether to include readable/cached script source.',
 decompile:'Opt into potentially blocking native script decompilation.',
 bytecode:'Opt into native script bytecode constant scanning.',
 caseSensitive:'Whether text matching is case-sensitive.',
 query:'Literal search substring.',
 source:'Luau source code to compile or execute.',
 vm:'Optional VM execution mode (persistent or reset).',
 vmKey:'Optional isolated persistent VM slot name.',
 segments:'Ordered exact child-name path segments from root.',
 pivot:'Target world CFrame encoded as a typed Roblox value.',
 origin:'Typed Vector3 ray origin in world studs.',
 direction:'Typed Vector3 ray direction including length (<=15000 studs).',
 excludeIds:'Instance handles excluded from spatial queries or raycasts.',
 ignoreWater:'Whether Terrain water is ignored by the raycast.',
 startLine:'One-based first script line to read.',
 lineCount:'Maximum number of script lines to read (1-400).',
 kind:'Drawing primitive class to create.',
 data:'Input string or Base64 payload (<=8192 chars).',
 algorithm:'Cryptographic hash algorithm (default sha256).',
 size:'Byte count or typed Vector3 bounding size.',
 key:'Symmetric encryption/decryption key.',
 iv:'Initialization vector for symmetric cipher.',
 path:'Relative path inside the sandboxed Dex AI workspace.',
 text:'UTF-8 text content or literal log filter.',
 button:'Mouse button signal to fire (left or right).',
 submit:'Whether to simulate pressing Enter on FocusLost.',
 fpsCap:'Target client frame rate cap (0 requests uncapped, max 1000).',
 arguments:'Positional argument tuple using typed Dex values.',
 changes:'Ordered list of 1-16 tracked edit commands to apply atomically.',
 condition:'Declarative client condition to evaluate or await.',
 timeoutSeconds:'Cooperative time budget in seconds.',
 pollIntervalSeconds:'Polling interval in seconds while awaiting condition.',
 checks:'Declarative assertions evaluated in a single bounded pass.',
 requests:'Allowlisted read commands executed sequentially in one batch.',
 stopOnError:'Stop executing remaining batch items after the first error.',
 shape:'Spatial volume query shape (box or radius).',
 cframe:'Typed CFrame center/orientation for box queries.',
 center:'Typed Vector3 center point for radius queries.',
 radius:'Positive search radius in studs (<=10000).',
 playingOnly:'Return only currently playing Sound instances.',
 afterSequence:'Log sequence cursor from a prior dex_get_logs response.',
 level:'Exact client log severity filter.',
 section:'Capture section to page through.',
 label:'Human-readable marker or assertion label.',
};
const describeShape=shape=>Object.fromEntries(Object.entries(shape).map(([key,schema])=>[
 key,schema?.description||!FIELD_DOCS[key]||typeof schema?.describe!=='function'?schema:schema.describe(FIELD_DOCS[key]),
]));
const definition=(name,description,grant,shape)=>({
 name,description,grant,
 schema:z.strictObject({
  ...describeShape(shape),
  sessionId:z.uuid().optional().describe('Target paired Dex session UUID; omit when only one session is connected.'),
  commandId:z.uuid().optional().describe('Optional client-generated UUID for idempotent command status lookup.'),
 }),
});
export const BATCH_READ_TOOLS=Object.freeze(["dex_get_session","dex_get_capabilities","dex_get_tree","dex_find_instances","dex_get_instance","dex_get_selection","dex_get_properties","dex_get_attributes","dex_get_tags","dex_get_history","dex_list_players","dex_get_player","dex_get_camera","dex_get_run","dex_resolve_path","dex_get_ancestors","dex_get_class_schema","dex_get_bounds","dex_get_ui_layout","dex_raycast","dex_get_job","dex_list_watches","dex_get_remote_info","dex_list_remotes","dex_get_call","dex_list_calls","dex_list_remote_watches","dex_list_captures","dex_get_capture","dex_read_capture","dex_get_capture_assets","dex_get_capture_relationships","dex_inspect_instances","dex_get_ui_at_point","dex_world_to_screen","dex_screen_to_ray","dex_query_parts","dex_get_lighting","dex_compare_instances","dex_get_ui_diagnostics","dex_get_text_metrics","dex_get_character_state","dex_get_input_state","dex_get_runtime_stats","dex_get_logs"]);
const conditionTarget=z.union([z.strictObject({instanceId:id}),z.strictObject({rootId:id,path:z.array(z.string().min(1).max(128)).max(16)})]);
const comparisonOp=z.enum(['eq','ne','lt','lte','gt','gte','contains']);
const expectedValue=z.unknown().refine(value=>value!==undefined&&value!==null,'Expected is required; use {type:"nil"} for nil');
const condition=z.discriminatedUnion('kind',[
 z.strictObject({kind:z.literal('exists'),target:conditionTarget,expected:z.boolean().optional()}),
 z.strictObject({kind:z.literal('property'),target:conditionTarget,name:z.string().min(1).max(128),expected:expectedValue,op:comparisonOp.optional(),tolerance:z.number().finite().min(0).max(1000000).optional()}),
 z.strictObject({kind:z.literal('attribute'),target:conditionTarget,name:z.string().min(1).max(128),expected:expectedValue,op:comparisonOp.optional(),tolerance:z.number().finite().min(0).max(1000000).optional()}),
 z.strictObject({kind:z.literal('tag'),target:conditionTarget,name:z.string().min(1).max(128),expected:z.boolean().optional()}),
 z.strictObject({kind:z.literal('class'),target:conditionTarget,className:z.string().min(1).max(128)}),
 z.strictObject({kind:z.literal('child_count'),target:conditionTarget,expected:z.number().int().min(0).max(10000),op:z.enum(['eq','ne','lt','lte','gt','gte']).optional(),tolerance:z.number().finite().min(0).max(1000000).optional()}),
]);
export const TOOLS=[
 definition('dex_wait_for_condition','Start a cancellable client condition wait job; poll dex_get_job. Supports exact handle or unambiguous root/path, existence, property/attribute, tag, class and direct-child count. Typed values, literal contains, numeric tolerance. Timeout default5/max20 seconds, polling default0.1/min0.05 seconds; zero timeout makes one immediate check. No scripts/listeners.','inspect',{condition,timeoutSeconds:z.number().finite().min(0).max(20).optional(),pollIntervalSeconds:z.number().finite().min(.05).max(1).optional()}),
 definition('dex_assert_conditions','Evaluate 1–32 declarative client assertions now, returning passed/failed/unavailable, expected vs actual and aggregate counts. Unavailable does not pass; typed nil/false preserved. Non-atomic bounded snapshot, no code execution.','inspect',{checks:z.array(z.strictObject({label:z.string().max(100).optional(),condition})).min(1).max(32)}),
 definition('dex_batch_read','Run 1–8 allowlisted read commands in this session, with individual results/errors. No edits, remotes, code, job creation, clearing/cancelling, nested batches or nested session/command IDs. Sequential/non-atomic; 48KiB conservative response budget, default5/max10 second cooperative budget. Oversized results omitted explicitly; native calls cannot be forcibly timed out.','inspect',{requests:z.array(z.strictObject({command:z.enum(BATCH_READ_TOOLS),args:map.optional()})).min(1).max(8),stopOnError:z.boolean().optional(),timeoutSeconds:z.number().finite().min(.05).max(10).optional()}),
 definition('dex_compare_instances','Compare two client-visible objects with typed property/attribute/tag differences. Default properties are canonical metadata intersection (Source excluded). Unavailable reads are explicit, not equal; false/nil preserved, output bounded.','inspect',{leftId:id,rightId:id,properties:z.array(z.string().min(1).max(128)).min(1).max(32).optional(),includeAttributes:z.boolean().optional(),includeTags:z.boolean().optional()}),
 definition('dex_summarize_hierarchy','Start a bounded hierarchy summary job (dex_get_job): class counts, scripts/geometry, depth and duplicate sibling-name groups with exact parent IDs. Includes root and reports partial coverage; no exhaustive GetDescendants scan.','inspect',{rootId:id,maxNodes:z.number().int().min(1).max(10000).optional(),topClasses:z.number().int().min(1).max(50).optional()}),
 definition('dex_validate_references','Start a bounded structural-reference inspection job (dex_get_job) for values, primary parts, joints, attachments and adornments. Nil/outside-root links are informational candidates, not automatically errors. No script execution/decompilation.','inspect',{rootId:id,maxNodes:z.number().int().min(1).max(5000).optional(),limit:z.number().int().min(1).max(100).optional()}),
 definition('dex_get_ui_diagnostics','Explain one game GuiObject layout/visibility with ancestor state, clipping intersections and relevant layout/constraint components. Bounded per-field evidence with warnings; rotated clipping is approximate and no semantic clickability guarantee is made.','inspect',{instanceId:id}),
 definition('dex_get_text_metrics','Read actual engine TextBounds/TextFits and font/wrapping/scaling state for one text GUI. Plain legacy-font measurement only where supported; custom-font/rich/scaled limitations and property errors are explicit. Does not modify text.','inspect',{instanceId:id}),
 definition('dex_get_character_state','Read a client-visible player character, Humanoid movement/health/state, root physics and equipped tools. Defaults to LocalPlayer. Missing/unreplicated character reported explicitly; no manipulation or server authority.','inspect',{userId:z.number().int().min(0).max(Number.MAX_SAFE_INTEGER).optional()}),
 definition('dex_get_input_state','Read current client input capabilities, mouse position, up to64 pressed keys, and allowed focused game textbox identity. No textbox content, synthetic input, recording or listeners.','inspect',empty),
 definition('dex_get_runtime_stats','Read client memory totals/categories, run flags and Workspace physics/streaming state with timestamps and individual errors. Optional physics FPS is not rendered-frame FPS; no server statistics or background sampling.','inspect',empty),
 definition('dex_inspect_instances','Read 1–20 exact objects with up to 16 properties each, optional attributes/tags, individual errors and bounded output. Typed nil/false preserved; no decompilation. Client-visible only.','inspect',{instanceIds:z.array(id).min(1).max(20),properties:z.array(z.string().min(1).max(128)).min(1).max(16).optional(),includeAttributes:z.boolean().optional(),includeTags:z.boolean().optional()}),
 definition('dex_query_instances','Start a bounded client hierarchy query job (dex_get_job). Root is included; class uses IsA, name is literal substring, all tags/typed attribute/property equality predicates are ANDed. Default 2000/max5000 visited nodes, max100 matches, explicit truncation; no evaluated code.','inspect',{rootId:id.optional(),className:z.string().min(1).max(128).optional(),name:z.string().min(1).max(256).optional(),caseSensitive:z.boolean().optional(),tags:z.array(z.string().min(1).max(128)).max(8).optional(),attributes:map.optional(),properties:map.optional(),limit:z.number().int().min(1).max(100).optional(),maxNodes:z.number().int().min(1).max(5000).optional()}),
 definition('dex_get_ui_at_point','Read native game GUI hit stacks at client screen pixels x/y, excluding Dex UI. Returns inset-adjusted query point and container-specific order, not guaranteed cross-container order or semantic clickability. CoreGui is opt-in; access errors reported.','inspect',{x:z.number().finite().min(-100000).max(100000),y:z.number().finite().min(-100000).max(100000),includeCoreGui:z.boolean().optional(),limit:z.number().int().min(1).max(50).optional()}),
 definition('dex_world_to_screen','Project 1–64 typed Vector3 world positions with the current client camera. Returns pixel coordinates, depth and on-screen flags; coordinateSpace selects native screen (default, GUI inset) or viewport convention.','inspect',{positions:z.array(map).min(1).max(64),coordinateSpace:z.enum(['screen','viewport']).optional()}),
 definition('dex_screen_to_ray','Convert current client camera screen/viewport pixel coordinates to a typed world ray. Does not select or raycast; use dex_raycast with its origin/direction.','inspect',{x:z.number().finite().min(-100000).max(100000),y:z.number().finite().min(-100000).max(100000),coordinateSpace:z.enum(['screen','viewport']).optional()}),
 definition('dex_query_parts','Query client Workspace bounding-volume overlap candidates, not exact mesh collision. Shape box requires typed CFrame cframe and Vector3 size; radius requires Vector3 center and positive radius<=10000. Per-axis size<=20000, exclusions<=100, native results capped.','inspect',{shape:z.enum(['box','radius']),cframe:map.optional(),size:map.optional(),center:map.optional(),radius:z.number().finite().positive().max(10000).optional(),excludeIds:z.array(id).max(100).optional(),limit:z.number().int().min(1).max(100).optional()}),
 definition('dex_get_assembly','Start a client physics inspection job (dex_get_job) from one BasePart. Bounded direct-neighbor graph walk, assembly state and joints, with truncation and per-field errors; no recursive whole-assembly query or mutations.','inspect',{instanceId:id,limit:z.number().int().min(1).max(100).optional()}),
 definition('dex_get_playing_animations','Start a job inspecting client-visible playing animation tracks under an Animator/character root. Returns bounded track descriptors and asset IDs, not invented track handles. Does not play/load animations; get results with dex_get_job.','inspect',{instanceId:id,limit:z.number().int().min(1).max(50).optional(),maxNodes:z.number().int().min(1).max(5000).optional()}),
 definition('dex_get_sound_state','Start a client audio-state query job under rootId. Reads asset references, playback/loading/time/volume and spatial settings without playing/loading audio. Use dex_get_job; scanning and output are capped.','inspect',{rootId:id,playingOnly:z.boolean().optional(),limit:z.number().int().min(1).max(100).optional(),maxNodes:z.number().int().min(1).max(5000).optional()}),
 definition('dex_get_lighting','Read a bounded snapshot of client Lighting and immediate Sky/Atmosphere/post-effects with typed values and per-property errors. Does not change environment or imply server state.','inspect',empty),
 definition('dex_get_logs','Read bounded client-only output, warnings and errors captured while Dex MCP is connected; no server logs. Poll afterSequence using the previous nextSequence (last examined entry). Filters: exact level and case-sensitive literal text. timestamp is Unix milliseconds; droppedSinceCursor reports lost entries, droppedMessages is cumulative across overflow/clear/teardown. Large messages/pages are capped.','inspect',{afterSequence:z.number().int().min(0).max(Number.MAX_SAFE_INTEGER).optional(),limit:z.number().int().min(1).max(200).optional(),level:z.enum(['output','info','warning','error']).optional(),text:z.string().max(1024).optional()}),
 definition('dex_clear_logs',"Clear only Dex MCP's client log buffer, never Roblox Output. Sequence IDs keep increasing. Returns the cleared count and a new polling cursor.",'inspect',empty),
 definition('dex_get_session','Inspect the connected Dex game and client session metadata, including placeId, jobId, LocalPlayer identity, and client DataModel root. Data is client-visible, not server authority.','inspect',empty),
 definition('dex_get_capabilities','Read the live Dex protocol version, supported bridge command names, execution scope, and timeout capabilities for the connected client.','inspect',empty),
 definition('dex_get_tree','Read a bounded, paginated slice of the client-visible instance hierarchy; returned Dex instance IDs remain stable across renames and reparenting.','inspect',{rootId:id.optional(),cursor:z.string().max(300).optional(),limit:z.number().int().min(1).max(200).optional(),depth:z.number().int().min(1).max(8).optional()}),
 definition('dex_find_instances','Search client-visible instances by literal name substring and/or ClassName under an optional root without altering Dex Explorer UI search state.','inspect',{name:z.string().max(200).optional(),className:z.string().max(100).optional(),rootId:id.optional(),cursor:z.string().max(300).optional(),limit:z.number().int().min(1).max(200).optional()}),
 definition('dex_get_instance','Read one client-visible instance summary, class, parent path, child count, and provenance from its Dex handle without mutating game state.','inspect',{instanceId:id}),
 definition('dex_get_selection','Read the current Dex Explorer selection as bounded client-visible instance summaries without modifying selection or focus.','inspect',empty),
 definition('dex_set_selection','Replace, add to, or remove from the live Dex Explorer selection using exact instance handles. Requires Edit objects grant.','edit',{instanceIds:z.array(id).max(100),mode:z.enum(['set','add','remove']).optional()}),
 definition('dex_get_properties','Read 1-64 reflection-validated properties (including hidden properties when supported by the executor) with typed Roblox values and per-property errors.','inspect',{instanceId:id,properties:strings.optional()}),
 definition('dex_set_properties','Write reflection-validated properties across target instances in a single undoable Dex history transaction (using sethiddenproperty/setscriptable fallbacks when available).','edit',{instanceIds:ids,properties:map}),
 definition('dex_get_attributes','Read all custom Roblox attributes on one client-visible instance as typed Dex values without mutating game state.','inspect',{instanceId:id}),
 definition('dex_set_attributes','Set or delete custom Roblox attributes across target instances in Dex undo history; pass {type:"nil"} to remove an attribute.','edit',{instanceIds:ids,attributes:map}),
 definition('dex_get_tags','Read all CollectionService tags currently assigned to one client-visible instance without modifying tag state.','inspect',{instanceId:id}),
 definition('dex_set_tags','Add, remove, or replace CollectionService tags on target instances as an undoable Dex history transaction.','edit',{instanceIds:ids,tags:strings,mode:z.enum(['add','remove','replace']).optional()}),
 definition('dex_create_instances','Instantiate an insertable Roblox class under an exact parent with optional name and initial typed properties, recorded in Dex undo history.','edit',{className:z.string().min(1).max(100),parentId:id,name:z.string().min(1).max(200).optional(),properties:map.optional()}),
 definition('dex_reparent_instances','Move target instances under an exact parent handle in Dex undo history; service moves and ancestor cycles are rejected.','edit',{instanceIds:ids,parentId:id}),
 definition('dex_delete_instances','Detach target instances from the hierarchy through reversible Dex undo history without permanent Destroy() side effects where supported.','edit',{instanceIds:ids}),
 definition('dex_transform_instances','Move, rotate, or scale selected 3D geometry in World or Local space through Dex undoable transforms. Vector3 uses {type:"Vector3",x,y,z}; rotation is in degrees.','edit',{instanceIds:ids,operation:z.enum(['move','rotate','scale']),value:z.union([z.number().finite(),map]),space:z.enum(['World','Local']).optional()}),
 definition('dex_get_history','Read the current Dex undo/redo stack index, head token, and bounded transaction names required before calling dex_undo or dex_redo.','inspect',empty),
 definition('dex_undo','Undo the latest Dex history transaction when expectedIndex and expectedHead match the current state returned by dex_get_history.','edit',{expectedIndex:z.number().int().min(0),expectedHead:id}),
 definition('dex_redo','Redo the next Dex history transaction when expectedIndex and expectedHead match the current state returned by dex_get_history.','edit',{expectedIndex:z.number().int().min(0),expectedHead:id}),
 definition('dex_list_players','List all currently connected players visible to the Roblox client with userId, name, displayName, team, and character presence.','inspect',empty),
 definition('dex_get_player','Inspect one client-visible Player and their replicated character model summary; defaults to LocalPlayer when userId is omitted.','inspect',{userId:z.number().int().min(0).optional()}),
 definition('dex_move_local_player','Move the LocalPlayer character root to a typed world Vector3 position on the client; server anti-cheat or physics authority may override it.','edit',{position:map}),
 definition('dex_get_camera','Read Workspace.CurrentCamera CFrame, Focus, FieldOfView, CameraType, ViewportSize, and subject metadata from the local client.','inspect',empty),
 definition('dex_set_camera','Update writable Workspace.CurrentCamera properties on the client using typed Roblox values recorded in Dex history.','edit',{properties:map}),
 definition('dex_run_luau','Execute explicit Luau in the client/executor context. Not sandboxed or generally undoable; blocking native calls cannot be guaranteed cancellable.','execute',{source:z.string().min(1).max(64000),vm:z.enum(['persistent','reset']).optional(),vmKey:z.string().min(1).max(96).optional()}),
 definition('dex_get_run','Poll the status, return values, and bounded console output of an asynchronous Luau execution started with dex_run_luau or dex_load_file.','inspect',{runId:id}),
 definition('dex_resolve_path','Resolve an ordered array of exact child-name path segments from DataModel or rootId, returning every matching candidate when sibling names collide.','inspect',{rootId:id.optional(),segments:z.array(z.string().min(1).max(512)).max(32)}),
 definition('dex_get_ancestors','Read the ordered parent chain from DataModel down to one exact client-visible instance handle without mutating hierarchy state.','inspect',{instanceId:id}),
 definition('dex_get_class_schema','Read inherited Roblox reflection property definitions, value types, categories, and read-only/hidden tags for an exact ClassName.','inspect',{className:z.string().min(1).max(128)}),
 definition('dex_rename_instance','Change the Name property of one editable instance handle as a reversible Dex undo history transaction.','edit',{instanceId:id,name:z.string().min(1).max(512)}),
 definition('dex_duplicate_instances','Clone up to 20 independent instance roots (capped at 2000 total descendants) under their existing parents or an explicit parentId with undo support.','edit',{instanceIds:z.array(id).min(1).max(20),parentId:id.optional()}),
 definition('dex_get_bounds','Compute combined axis-aligned or local bounding box center, size, and pivot for 1-100 Workspace parts or models.','inspect',{instanceIds:ids,space:z.enum(['World','Local']).optional()}),
 definition('dex_set_pivot','Set the world pivot CFrame on an unlocked BasePart or Model using a typed CFrame value in Dex undo history.','edit',{instanceId:id,pivot:map}),
 definition('dex_get_ui_layout','Read GuiObject Position, Size, AnchorPoint, Rotation, Visibility, ZIndex, and resolved AbsolutePosition/AbsoluteSize pixel bounds.','inspect',{instanceId:id}),
 definition('dex_set_ui_layout','Edit supported GuiObject Position/Size/Rotation/AnchorPoint/Visible/ZIndex/LayoutOrder properties. Layout constraints may override values.','edit',{instanceIds:ids,properties:map}),
 definition('dex_raycast','Cast a client-visible Workspace ray from a typed Vector3 origin along a direction vector (magnitude <=15000 studs) and return hit part, position, normal, and material.','inspect',{origin:map,direction:map,excludeIds:z.array(id).max(100).optional(),ignoreWater:z.boolean().optional()}),
 definition('dex_save_camera','Capture a session-local snapshot of Workspace.CurrentCamera transform and FOV so it can be restored later with dex_restore_camera.','inspect',empty),
 definition('dex_restore_camera','Restore Workspace.CurrentCamera from a previously saved session snapshotId if the camera instance is still valid, recorded in history.','edit',{snapshotId:id}),
 definition('dex_focus_camera','Position and aim Workspace.CurrentCamera to frame the bounding volume of target Workspace instances as an undoable edit.','edit',{instanceIds:ids}),
 definition('dex_check_luau','Compile Luau source in the client environment to verify syntax and report line/message diagnostics without executing the chunk.','inspect',{source:z.string().min(1).max(64000)}),
 definition('dex_read_script','Start a job reading script lines. Decompiled source is approximate; decompile=true explicitly permits a potentially blocking native call. Use dex_get_job for results.','inspect',{instanceId:id,startLine:z.number().int().min(1).max(1000000).optional(),lineCount:z.number().int().min(1).max(400).optional(),decompile:z.boolean().optional()}),
 definition('dex_find_references','Start a bounded reference-search job; direct links are confirmed, script text/constants are candidates. bytecode=true opts into native bytecode reads.','inspect',{instanceId:id,bytecode:z.boolean().optional()}),
 definition('dex_get_job','Poll the status, progress, and bounded result payload of an asynchronous session analysis, query, or capture job.','inspect',{jobId:id}),
 definition('dex_cancel_job','Request cooperative cancellation of a running session analysis job; in-flight native decompile calls cannot be forcibly interrupted.','inspect',{jobId:id}),
 definition('dex_watch_instance','Start one of at most two bounded ring-buffer watches recording property, attribute, and descendant changes under an instance.','inspect',{instanceId:id}),
 definition('dex_list_watches','List active bridge-owned instance activity watches, target handles, buffered event counts, and coverage status.','inspect',empty),
 definition('dex_get_events','Read bounded property/attribute/ancestry events after a sequence ID. Dropped reports ring-buffer loss.','inspect',{watchId:id,afterId:z.number().int().min(0).optional(),limit:z.number().int().min(1).max(100).optional()}),
 definition('dex_stop_watch','Disconnect and release an active bridge-owned instance activity watch by watchId without affecting game listeners.','inspect',{watchId:id}),
 definition('dex_draw_create','Create a session-owned executor Drawing overlay (Line, Text, Circle, Square, Quad, Triangle, or Image) with typed visual properties. Requires Run code.','execute',{kind:z.enum(['Line','Text','Circle','Square','Quad','Triangle','Image']),properties:map.optional()}),
 definition('dex_draw_update','Update visual properties on one session-owned executor Drawing overlay by drawingId. Requires Run code.','execute',{drawingId:id,properties:map}),
 definition('dex_draw_remove','Destroy and remove one session-owned executor Drawing overlay by drawingId. Requires Run code.','execute',{drawingId:id}),
 definition('dex_draw_clear','Destroy and remove all executor Drawing overlays created by this Dex MCP session. Requires Run code.','execute',empty),
 definition('dex_list_drawings','List active executor Drawing overlay handles and primitive kinds owned by this Dex MCP session.','inspect',empty),
 definition('dex_crypt_base64_encode','Encode UTF-8 text (up to 8192 characters) into Base64 using the client executor crypt library without mutating state.','inspect',{data:z.string().max(8192)}),
 definition('dex_crypt_base64_decode','Decode a Base64 string via the client executor crypt library, returning UTF-8 text or safe Base64 metadata for binary bytes.','inspect',{data:z.string().max(8192)}),
 definition('dex_crypt_hash','Compute a cryptographic digest (sha1, sha256, sha384, sha512, or md5) over up to 8192 characters using the client executor crypt library.','inspect',{data:z.string().max(8192),algorithm:z.enum(['sha1','sha256','sha384','sha512','md5']).optional()}),
 definition('dex_crypt_generate_bytes','Generate 1-1024 cryptographically random bytes encoded as Base64 using the client executor crypt library.','inspect',{size:z.number().int().min(1).max(1024).optional()}),
 definition('dex_crypt_generate_key','Generate a random Base64 symmetric encryption key using the client executor crypt library without storing secrets.','inspect',empty),
 definition('dex_crypt_encrypt','Encrypt plaintext (up to 8192 chars) via the client executor crypt library using a supplied key, optional IV, and CBC/CTR mode.','inspect',{data:z.string().max(8192),key:z.string().min(1).max(8192),iv:z.string().max(8192).optional(),mode:z.enum(['CBC','CTR']).optional()}),
 definition('dex_crypt_decrypt','Decrypt Base64 ciphertext via the client executor crypt library using the supplied symmetric key, IV, and CBC/CTR mode.','inspect',{data:z.string().max(8192),key:z.string().min(1).max(8192),iv:z.string().min(1).max(8192),mode:z.enum(['CBC','CTR']).optional()}),
 definition('dex_file_exists','Check whether a relative path inside the sandboxed dex-explorer/bridge-files workspace exists as a file or folder. Requires Run code.','execute',{path:z.string().min(1).max(180)}),
 definition('dex_list_files','List up to 200 child files and folders inside the sandboxed dex-explorer/bridge-files workspace directory. Requires Run code.','execute',{path:z.string().min(1).max(180).optional()}),
 definition('dex_read_file','Read a bounded UTF-8 text file from the sandboxed dex-explorer/bridge-files workspace directory. Requires Run code.','execute',{path:z.string().min(1).max(180)}),
 definition('dex_write_file','Create or overwrite a UTF-8 text file (up to 64000 bytes) inside the sandboxed dex-explorer/bridge-files workspace. Requires Run code.','execute',{path:z.string().min(1).max(180),text:z.string().max(64000)}),
 definition('dex_append_file','Append UTF-8 text (up to 64000 bytes) to a file inside the sandboxed dex-explorer/bridge-files workspace. Requires Run code.','execute',{path:z.string().min(1).max(180),text:z.string().max(64000)}),
 definition('dex_make_folder','Create a subdirectory inside the sandboxed dex-explorer/bridge-files workspace on the client executor. Requires Run code.','execute',{path:z.string().min(1).max(180)}),
 definition('dex_delete_file','Delete a single file inside the sandboxed dex-explorer/bridge-files workspace on the client executor. Requires Run code.','execute',{path:z.string().min(1).max(180)}),
 definition('dex_delete_folder','Delete a folder inside the sandboxed dex-explorer/bridge-files workspace on the client executor. Requires Run code.','execute',{path:z.string().min(1).max(180)}),
 definition('dex_get_custom_asset','Resolve a local rbxasset:// custom asset content URI via getcustomasset for a file in the Dex AI workspace. Requires Run code.','execute',{path:z.string().min(1).max(180)}),
 definition('dex_load_file','Compile and execute a Luau file from the sandboxed Dex AI workspace; poll dex_get_run with the returned runId. Requires Run code.','execute',{path:z.string().min(1).max(180)}),
 definition('dex_get_gui_text','Read Text and ContentText (up to 2048 characters) from a client-visible TextLabel, TextButton, or TextBox without mutating UI state.','inspect',{instanceId:id}),
 definition('dex_set_gui_text','Update the Text property (up to 2048 characters) on a TextLabel, TextButton, or TextBox in Dex undo history. Requires Edit objects.','edit',{instanceId:id,text:z.string().max(2048)}),
 definition('dex_click_button','Fire a GuiButton left or right click/activated signal via executor firesignal support. Requires Run code grant.','execute',{instanceId:id,button:z.enum(['left','right']).optional()}),
 definition('dex_fire_click_detector','Trigger a Workspace ClickDetector mouse click or right-click via executor fireclickdetector. Requires Run code grant.','execute',{instanceId:id,button:z.enum(['left','right']).optional()}),
 definition('dex_fire_proximity_prompt','Trigger a Workspace ProximityPrompt interaction via executor fireproximityprompt. Requires Run code grant.','execute',{instanceId:id}),
 definition('dex_type_text_box','Focus a TextBox and replace its text. Set submit=true to release focus as Enter. Requires Run code.','execute',{instanceId:id,text:z.string().max(2048),submit:z.boolean().optional()}),
 definition('dex_get_executor_info','Report availability of optional executor primitives (signals, click/prompt triggers, FPS cap, clipboard, hidden properties, and file dialogs).','inspect',empty),
 definition('dex_get_fps_cap','Read the active client frame-rate cap from the executor via getfpscap without changing rendering settings.','inspect',empty),
 definition('dex_set_fps_cap','Set the executor’s local FPS cap. Use 0 to request uncapped. Requires Run code.','execute',{fpsCap:z.number().int().min(0).max(1000)}),
 definition('dex_set_clipboard','Copy UTF-8 text (up to 2048 characters) to the host OS clipboard through the client executor. Requires Run code.','execute',{text:z.string().max(2048)}),
 definition('dex_preview_instance','Open a Workspace BasePart or Model inside the Dex Explorer 3D ModelViewer window on the client. Requires Edit objects.','edit',{instanceId:id}),
 definition('dex_reveal_instance','Expand ancestors and scroll Dex Explorer to reveal an instance row without altering current selection. Requires Edit objects.','edit',{instanceId:id}),
 definition('dex_list_remotes','Discover RemoteEvents/Functions and optionally Bindables without invoking anything. Refine root/name if truncated.','inspect',{rootId:id.optional(),name:z.string().max(200).optional(),includeBindables:z.boolean().optional(),limit:z.number().int().min(1).max(200).optional()}),
 definition('dex_get_remote_info','Inspect endpoint class, exact identity and available operation. Argument contracts cannot be inferred from engine metadata.','inspect',{instanceId:id}),
 definition('dex_fire_remote','Explicitly call FireServer on one RemoteEvent/UnreliableRemoteEvent. Requires Run code. arguments is a positional tuple; use {type:"nil"} for nil slots and {type:"Table",entries:[{key:"x",value:1}]} for tables. Sent does not mean server accepted it. Never automatically retry.','execute',{instanceId:id,arguments:z.array(z.unknown()).max(64).optional()}),
 definition('dex_invoke_remote','Explicitly invoke one RemoteFunction on the server with typed positional arguments. Returns a callId immediately; use dex_get_call. Pending/slow does not mean cancelled or safe to retry. Requires Run code.','execute',{instanceId:id,arguments:z.array(z.unknown()).max(64).optional()}),
 definition('dex_fire_bindable','Fire one client-visible BindableEvent with typed positional arguments. Requires Run code; effects are not undoable.','execute',{instanceId:id,arguments:z.array(z.unknown()).max(64).optional()}),
 definition('dex_invoke_bindable','Invoke one client-visible BindableFunction; returns a callId for async result retrieval. Requires Run code.','execute',{instanceId:id,arguments:z.array(z.unknown()).max(64).optional()}),
 definition('dex_get_call','Get explicit remote/bindable call status, preserved nil/false returns and serialization errors. No replay.','inspect',{callId:id}),
 definition('dex_list_calls','List bounded metadata for remote and bindable invocations dispatched by this session; inspect full returns via dex_get_call.','inspect',empty),
 definition('dex_watch_remote','Subscribe to incoming OnClientEvent or BindableEvent.Event. Does not hook outgoing game calls or replace function callbacks.','inspect',{instanceId:id}),
 definition('dex_get_remote_events','Retrieve bounded incoming event tuples and dropped count after a sequence cursor.','inspect',{watchId:id,afterId:z.number().int().min(0).optional(),limit:z.number().int().min(1).max(50).optional()}),
 definition('dex_stop_remote_watch','Disconnect and release one bridge-owned incoming RemoteEvent or BindableEvent subscription by watchId.','inspect',{watchId:id}),
 definition('dex_list_remote_watches','List active bridge-owned incoming RemoteEvent and BindableEvent subscriptions with buffered counts and drop telemetry.','inspect',empty),
 definition('dex_apply_changes','Apply 1–16 tracked object edits as one history transaction with rollback on failure. Supports set_properties, set_attributes, set_tags, reparent_instances, rename_instance, set_pivot and set_ui_layout (full dex_ command names). No remotes or arbitrary code.','edit',{changes:z.array(z.strictObject({command:z.enum(['dex_set_properties','dex_set_attributes','dex_set_tags','dex_reparent_instances','dex_rename_instance','dex_set_pivot','dex_set_ui_layout']),args:map})).min(1).max(16)}),
 definition('dex_cancel_run','Request best-effort cooperative cancellation of an in-flight Luau run started by this Dex session. Requires Run code.','execute',{runId:id}),
 ...captureTools(definition,id),
];
export const toolByName=new Map(TOOLS.map(t=>[t.name,t]));
// Validate nested reads with their existing strict schemas before dispatching a batch.
const batchTool=toolByName.get('dex_batch_read');
batchTool.schema=batchTool.schema.superRefine((value,ctx)=>{
 for(const [index,item]of value.requests.entries()){
  const args=item.args||{};
  if(Object.hasOwn(args,'sessionId')||Object.hasOwn(args,'commandId')){
   ctx.addIssue({code:'custom',path:['requests',index,'args'],message:'Nested sessionId/commandId are not supported'});continue;
  }
  const parsed=toolByName.get(item.command).schema.safeParse(args);
  if(!parsed.success)ctx.addIssue({code:'custom',path:['requests',index,'args'],message:parsed.error.issues.map(i=>i.path.join('.')+': '+i.message).join('; ').slice(0,400)});
 }
});
export const grantsSchema=z.strictObject({inspect:z.literal(true),edit:z.boolean(),execute:z.boolean()});
export const registrationSchema=z.strictObject({grants:grantsSchema,info:z.strictObject({placeId:z.union([z.string().max(30),z.number().finite()]).optional(),jobId:z.string().max(100).optional(),userId:z.union([z.string().max(30),z.number().finite()]).optional(),displayName:z.string().max(120).optional(),release:z.string().max(120).optional()})});
export function validateArgs(name,args,sessionId){
 const tool=toolByName.get(name);if(!tool)fail('unknown_tool','Unknown Dex command');
 const parsed=tool.schema.safeParse(args||{});if(!parsed.success)fail('invalid_arguments',parsed.error.issues.map(i=>i.path.join('.')+': '+i.message).join('; ').slice(0,800));
 const {sessionId:requested,commandId,...payload}=parsed.data;
 if(requested&&requested!==sessionId)fail('wrong_session','This connection key belongs to another Dex session',403);
 validateJson(payload);
 return {tool,args:payload,commandId};
}
export function validateJson(value,depth=0,count={n:0}){
 if(depth>16||++count.n>10000)fail('value_limit','Value exceeds depth or collection limits');
 if(typeof value==='number'&&!Number.isFinite(value))fail('invalid_value','Numbers must be finite');
 if(value&&typeof value==='object')for(const [key,item]of Object.entries(value)){
  if(['__proto__','prototype','constructor'].includes(key))fail('invalid_value','Reserved object key');
  validateJson(item,depth+1,count);
 }
}
export async function readJson(request,limit=LIMITS.body){
 if(Number(request.headers.get('content-length'))>limit)fail('payload_limit','Request body is too large',413);
 const reader=request.body?.getReader();let size=0;const chunks=[];
 if(reader)try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>limit){await reader.cancel();fail('payload_limit','Request body is too large',413);}chunks.push(value);}}finally{reader.releaseLock();}
 try {const value=JSON.parse(Buffer.concat(chunks).toString('utf8'));validateJson(value);return value;}catch(error){if(error instanceof BridgeError)throw error;fail('invalid_json','Expected a JSON body');}
}
