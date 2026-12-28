import type { RosettaEntry } from '../types';

export const ROSETTA_ENTRIES: RosettaEntry[] = [
  // ============================================================================
  // 1. Language (7 entries)
  // ============================================================================
  {
    id: 'lang-null-safety',
    category: 'Language',
    concept: 'Optional / Nullable Types',
    iosSwiftUI: 'T?, ?., ?? (nil-coalescing), !',
    iosUIKit: 'T?, ?., ?? (nil-coalescing), !',
    androidCompose: 'T?, ?., ?: (Elvis), !!',
    androidViews: 'T?, ?., ?: (Elvis), !!',
    summary:
      'Both Swift and Kotlin encode nullability in the type system; Kotlin’s Elvis operator `?:` mirrors Swift’s `??`, and Kotlin smart-casts after null checks.',
    gotcha:
      'Kotlin nullable types cannot nest (`Int??` collapses to `Int?`), and Java interop introduces platform types (`String!`) that can throw NullPointerException if unchecked.',
    moduleId: 'kotlin-for-swift',
    miniCode: {
      swift: `let title = article?.title ?? "Untitled"
if let author = article?.author {
    print(author.name)
}`,
      kotlin: `val title = article?.title ?: "Untitled"
val author = article?.author
if (author != null) {
    println(author.name) // Smart-cast to non-null!
}`,
    },
  },
  {
    id: 'lang-value-types',
    category: 'Language',
    concept: 'Value Models & Copy Semantics',
    iosSwiftUI: 'struct (value type, Equatable, Hashable)',
    iosUIKit: 'struct (value type, Equatable, Hashable)',
    androidCompose: 'data class (reference type + .copy())',
    androidViews: 'data class (reference type + .copy())',
    summary:
      'Kotlin `data class` synthesizes `equals`, `hashCode`, `toString`, destructuring, and `copy()`—the idiomatic stand-in for Swift `struct` models.',
    gotcha:
      'Unlike Swift structs, a Kotlin `data class` is still a heap-allocated reference type; immutability comes from declaring every property `val` and using immutable collections.',
    moduleId: 'kotlin-for-swift',
    miniCode: {
      swift: `struct User: Equatable {
    let id: String
    var name: String
}
var u2 = u1; u2.name = "Sam"`,
      kotlin: `data class User(
    val id: String,
    val name: String,
)
val u2 = u1.copy(name = "Sam")`,
    },
  },
  {
    id: 'lang-sum-types',
    category: 'Language',
    concept: 'Tagged Unions / Sum Types',
    iosSwiftUI: 'enum with associated values + switch',
    iosUIKit: 'enum with associated values + switch',
    androidCompose: 'sealed interface / sealed class + when',
    androidViews: 'sealed interface / sealed class + when',
    summary:
      'Kotlin `sealed interface` with `data object` / `data class` subtypes gives exhaustive compile-time `when` matching just like Swift associated-value enums.',
    gotcha:
      'Kotlin `enum class` cannot carry different payloads per case—reach for `sealed interface` (not `enum class`) whenever cases hold distinct associated data.',
    moduleId: 'kotlin-for-swift',
    miniCode: {
      swift: `enum LoadState {
    case loading
    case success([Item])
    case error(String)
}`,
      kotlin: `sealed interface LoadState {
    data object Loading : LoadState
    data class Success(val items: List<Item>) : LoadState
    data class Error(val message: String) : LoadState
}`,
    },
  },
  {
    id: 'lang-extensions',
    category: 'Language',
    concept: 'Extensions on Existing Types',
    iosSwiftUI: 'extension Type { func foo() }',
    iosUIKit: 'extension Type { func foo() }',
    androidCompose: 'fun Type.foo() / val Type.bar',
    androidViews: 'fun Type.foo() / val Type.bar',
    summary:
      'Kotlin declares extension functions and properties directly at top-level without wrapping them in an `extension {}` block.',
    gotcha:
      'Kotlin extensions are resolved statically by declared type (not dynamically overridden) and cannot add protocol/interface conformances to existing types like Swift `extension Foo: Bar`.',
    moduleId: 'kotlin-for-swift',
    miniCode: {
      swift: `extension String {
    var trimmed: String {
        trimmingCharacters(in: .whitespaces)
    }
}`,
      kotlin: `val String.trimmed: String
    get() = trim()

fun String.truncate(max: Int): String = take(max)`,
    },
  },
  {
    id: 'lang-scope-functions',
    category: 'Language',
    concept: 'Scoped Unwrapping & Configuration',
    iosSwiftUI: 'if let / guard let / closure init',
    iosUIKit: 'if let / guard let / closure init',
    androidCompose: '?.let {}, apply {}, also {}, run {}',
    androidViews: '?.let {}, apply {}, also {}, run {}',
    summary:
      'Kotlin replaces many `if let` and object-setup blocks with inline scope functions: `?.let` for nullable transforms, `apply` for configuring `this` and returning the receiver.',
    gotcha:
      'Avoid nesting `let`/`apply` blocks where `it` and `this` shadow each other; for early exit like Swift `guard let x else { return }`, write `val x = expr ?: return`.',
    moduleId: 'kotlin-for-swift',
    miniCode: {
      swift: `guard let id = selectedId else { return }
let req = URLRequest(url: url)
// configure req...`,
      kotlin: `val id = selectedId ?: return
val intent = Intent(ctx, DetailActivity::class.java).apply {
    putExtra("id", id)
}`,
    },
  },
  {
    id: 'lang-delegation',
    category: 'Language',
    concept: 'Property Wrappers & Delegates',
    iosSwiftUI: '@propertyWrapper / lazy var',
    iosUIKit: '@propertyWrapper / lazy var',
    androidCompose: 'by delegate (by lazy, by remember)',
    androidViews: 'by delegate (by lazy, by viewModels())',
    summary:
      'Kotlin’s `by` keyword delegates property getters/setters to a helper object—powering `by lazy`, Compose `by remember { mutableStateOf(...) }`, and `by viewModels()`.',
    gotcha:
      'Using `=` instead of `by` with `remember { mutableStateOf(0) }` gives you a `MutableState<Int>` wrapper requiring `.value` instead of unwrapping `Int` directly.',
    moduleId: 'kotlin-for-swift',
    miniCode: {
      swift: `lazy var formatter: DateFormatter = {
    let df = DateFormatter()
    df.dateStyle = .medium
    return df
}()`,
      kotlin: `val formatter: DateTimeFormatter by lazy {
    DateTimeFormatter.ofLocalizedDate(FormatStyle.MEDIUM)
}`,
    },
  },
  {
    id: 'lang-generics-variance',
    category: 'Language',
    concept: 'Generics, Variance & Type Erasure',
    iosSwiftUI: 'some / any Protocol, generic <T>',
    iosUIKit: 'some / any Protocol, generic <T>',
    androidCompose: 'out T / in T, inline fun <reified T>',
    androidViews: 'out T / in T, inline fun <reified T>',
    summary:
      'Kotlin supports declaration-site variance (`List<out T>` is covariant, `Comparable<in T>` contravariant) and `inline fun <reified T>` to inspect generic types at runtime.',
    gotcha:
      'Because the JVM erases generic type arguments at runtime, `value is List<String>` fails to compile unless erased (`List<*>`) or checked inside an `inline` `reified` function.',
    moduleId: 'kotlin-for-swift',
    miniCode: {
      swift: `func decode<T: Decodable>(_ data: Data) throws -> T {
    try JSONDecoder().decode(T.self, from: data)
}`,
      kotlin: `inline fun <reified T> decode(json: String): T =
    Json.decodeFromString<T>(json)`,
    },
  },

  // ============================================================================
  // 2. Lifecycle (6 entries)
  // ============================================================================
  {
    id: 'life-app-entry',
    category: 'Lifecycle',
    concept: 'App Process & Root Entry Point',
    iosSwiftUI: '@main struct MyApp: App + WindowGroup',
    iosUIKit: 'UIApplicationDelegate + UISceneDelegate',
    androidCompose: 'Application + Single MainActivity + setContent {}',
    androidViews: 'Application + AppCompatActivity + setContentView()',
    summary:
      'Android separates process initialization (`Application`, registered in `AndroidManifest.xml`) from UI window hosting (`MainActivity`).',
    gotcha:
      'All Activities, Services, and permissions must be declared in `AndroidManifest.xml`—forgetting to register `android:name=".MyApp"` means your `Application` subclass never runs.',
    moduleId: 'lifecycle-process-death',
    miniCode: {
      swift: `@main
struct MyApp: App {
    var body: some Scene {
        WindowGroup { RootNavView() }
    }
}`,
      kotlin: `@AndroidEntryPoint
class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent { AppTheme { AppNavHost() } }
    }
}`,
    },
  },
  {
    id: 'life-screen-lifecycle',
    category: 'Lifecycle',
    concept: 'Screen Lifecycle Callbacks',
    iosSwiftUI: '.onAppear / .onDisappear / scenePhase',
    iosUIKit: 'viewDidLoad / viewWillAppear / viewDidDisappear',
    androidCompose: 'LifecycleStartEffect / LifecycleResumeEffect',
    androidViews: 'onCreate / onStart / onResume / onPause / onStop',
    summary:
      'Android splits visibility (`onStart`/`onStop`) from foreground focus (`onResume`/`onPause`)—crucial in multi-window and picture-in-picture modes.',
    gotcha:
      'In split-screen multi-window, a visible screen can be `STARTED` without being `RESUMED`. Subscribe UI streams at `STARTED`, not `RESUMED`, so visible windows stay fresh.',
    moduleId: 'lifecycle-process-death',
    miniCode: {
      swift: `FeedView()
    .onAppear { tracker.startSession() }
    .onDisappear { tracker.endSession() }`,
      kotlin: `LifecycleStartEffect(Unit) {
    tracker.startSession()
    onStopOrDispose { tracker.endSession() }
}`,
    },
  },
  {
    id: 'life-config-change',
    category: 'Lifecycle',
    concept: 'Rotation & Configuration Changes',
    iosSwiftUI: 'In-place layout update (View stays alive)',
    iosUIKit: 'viewWillTransition(to:with:) (VC stays alive)',
    androidCompose: 'Activity destroyed & recreated (ViewModel survives)',
    androidViews: 'Activity/Fragment destroyed & recreated',
    summary:
      'By default, rotating an Android device or toggling Dark Mode destroys and recreates the entire Activity so Android can reload matching `res/` buckets.',
    gotcha:
      'Plain `remember { ... }` resets on rotation! Store screen state in a `ViewModel` or `rememberSaveable { ... }` so UI input survives configuration changes.',
    moduleId: 'lifecycle-process-death',
    miniCode: {
      swift: `// SwiftUI @State automatically survives rotation
@State private var query = ""`,
      kotlin: `// remember {} wipes on rotation; rememberSaveable survives!
var query by rememberSaveable { mutableStateOf("") }`,
    },
  },
  {
    id: 'life-process-death',
    category: 'Lifecycle',
    concept: 'Process Death State Restoration',
    iosSwiftUI: '@SceneStorage / NSUserActivity',
    iosUIKit: 'NSUserActivity / state restoration coder',
    androidCompose: 'rememberSaveable + SavedStateHandle',
    androidViews: 'onSaveInstanceState(Bundle) + SavedStateHandle',
    summary:
      'When Android kills a backgrounded process to reclaim RAM, `ViewModel` memory is wiped, but `SavedStateHandle` and `rememberSaveable` restore small serialized state on return.',
    gotcha:
      'You can simulate process death instantly via Developer Options → "Don’t keep activities" or `adb shell am kill <pkg>`—never assume `ViewModel` singletons survive backgrounding.',
    moduleId: 'lifecycle-process-death',
    miniCode: {
      swift: `@SceneStorage("draftText")
private var draftText = ""`,
      kotlin: `class EditorViewModel @Inject constructor(
    private val savedState: SavedStateHandle,
) : ViewModel() {
    val draft = savedState.getStateFlow("draftText", "")
}`,
    },
  },
  {
    id: 'life-permissions',
    category: 'Lifecycle',
    concept: 'Runtime Permissions',
    iosSwiftUI: 'AVCaptureDevice / CLLocationManager + Info.plist',
    iosUIKit: 'AVCaptureDevice / CLLocationManager + Info.plist',
    androidCompose: 'rememberLauncherForActivityResult(RequestPermission())',
    androidViews: 'registerForActivityResult(RequestPermission())',
    summary:
      'Declare permissions in `AndroidManifest.xml` (like `Info.plist` usage strings) and request dangerous permissions at runtime through the Activity Result Contracts API.',
    gotcha:
      'Android permanently suppresses the permission dialog after two denials; check `shouldShowRequestPermissionRationale()` and guide users to App Settings when denied permanently.',
    moduleId: 'lifecycle-process-death',
    miniCode: {
      swift: `let granted = await AVCaptureDevice.requestAccess(for: .video)`,
      kotlin: `val launcher = rememberLauncherForActivityResult(
    ActivityResultContracts.RequestPermission()
) { granted -> onCameraPermission(granted) }
Button(onClick = { launcher.launch(Manifest.permission.CAMERA) }) {
    Text("Enable Camera")
}`,
    },
  },
  {
    id: 'life-background-work',
    category: 'Lifecycle',
    concept: 'Deferrable Persistent Background Work',
    iosSwiftUI: 'BGTaskScheduler (BGProcessingTask)',
    iosUIKit: 'BGTaskScheduler (BGProcessingTask)',
    androidCompose: 'WorkManager (CoroutineWorker + Constraints)',
    androidViews: 'WorkManager (CoroutineWorker + Constraints)',
    summary:
      'Jetpack `WorkManager` guarantees execution of deferrable tasks (log uploads, offline sync) across app exits and device reboots, honoring network/battery constraints.',
    gotcha:
      'Never use raw `GlobalScope.launch` or a plain `Service` for work that must survive process termination—Android Doze mode kills unscheduled background processes aggressively.',
    moduleId: 'lifecycle-process-death',
    miniCode: {
      swift: `let req = BGProcessingTaskRequest(identifier: "com.app.sync")
req.requiresNetworkConnectivity = true
try? BGTaskScheduler.shared.submit(req)`,
      kotlin: `val request = OneTimeWorkRequestBuilder<SyncWorker>()
    .setConstraints(Constraints(requiredNetworkType = NetworkType.CONNECTED))
    .build()
WorkManager.getInstance(context).enqueue(request)`,
    },
  },

  // ============================================================================
  // 3. UI & Layout (7 entries)
  // ============================================================================
  {
    id: 'ui-stacks',
    category: 'UI & Layout',
    concept: 'Vertical & Horizontal Stacks',
    iosSwiftUI: 'VStack / HStack',
    iosUIKit: 'UIStackView (.vertical / .horizontal)',
    androidCompose: 'Column / Row',
    androidViews: 'LinearLayout (vertical / horizontal)',
    summary:
      'Compose `Column` and `Row` map directly to `VStack` and `HStack`, exposing `Arrangement` (main axis) and `Alignment` (cross axis) parameters.',
    gotcha:
      'Unlike SwiftUI `Spacer()`, Compose `Spacer(Modifier.weight(1f))` only expands flexibly when given `Modifier.weight(1f)` inside a `RowScope` or `ColumnScope`.',
    moduleId: 'compose-fundamentals',
    miniCode: {
      swift: `HStack(alignment: .center, spacing: 8) {
    Text("Total")
    Spacer()
    Text("$42")
}`,
      kotlin: `Row(
    verticalAlignment = Alignment.CenterVertically,
    horizontalArrangement = Arrangement.spacedBy(8.dp),
) {
    Text("Total")
    Spacer(Modifier.weight(1f))
    Text("$42")
}`,
    },
  },
  {
    id: 'ui-overlay',
    category: 'UI & Layout',
    concept: 'Overlapping / Z-Axis Container',
    iosSwiftUI: 'ZStack / .overlay()',
    iosUIKit: 'UIView subview z-order / Auto Layout',
    androidCompose: 'Box (with Modifier.align)',
    androidViews: 'FrameLayout (with layout_gravity)',
    summary:
      '`Box` layers children back-to-front in declaration order and lets individual children position themselves via `Modifier.align(Alignment.TopEnd)`.',
    gotcha:
      '`Modifier.align(...)` is only available inside `BoxScope`—if you extract a child into a separate `@Composable`, pass a `Modifier` parameter instead of expecting `BoxScope`.',
    moduleId: 'compose-fundamentals',
    miniCode: {
      swift: `ZStack(alignment: .topTrailing) {
    AvatarImage()
    BadgeDot()
}`,
      kotlin: `Box {
    AvatarImage()
    BadgeDot(Modifier.align(Alignment.TopEnd))
}`,
    },
  },
  {
    id: 'ui-lists',
    category: 'UI & Layout',
    concept: 'Virtualized Scrolling List',
    iosSwiftUI: 'List / LazyVStack inside ScrollView',
    iosUIKit: 'UITableView / UICollectionView (List layout)',
    androidCompose: 'LazyColumn / LazyRow',
    androidViews: 'RecyclerView + LinearLayoutManager',
    summary:
      '`LazyColumn` composes and lays out only visible items on demand, supporting sticky headers, content padding, and stable item keys.',
    gotcha:
      'Always pass `key = { it.id }` to `items(...)`—without stable keys, Compose keys items by index, breaking animations and scrambling per-row `remember` state on insertions.',
    moduleId: 'compose-fundamentals',
    miniCode: {
      swift: `List(articles, id: \\.id) { article in
    ArticleRow(article: article)
}`,
      kotlin: `LazyColumn(contentPadding = PaddingValues(16.dp)) {
    items(items = articles, key = { it.id }) { article ->
        ArticleRow(article = article)
    }
}`,
    },
  },
  {
    id: 'ui-grids',
    category: 'UI & Layout',
    concept: 'Virtualized Grid Layout',
    iosSwiftUI: 'LazyVGrid / LazyHGrid + GridItem',
    iosUIKit: 'UICollectionView + CompositionalLayout',
    androidCompose: 'LazyVerticalGrid + GridCells',
    androidViews: 'RecyclerView + GridLayoutManager',
    summary:
      '`LazyVerticalGrid(columns = GridCells.Adaptive(160.dp))` or `GridCells.Fixed(2)` maps directly to SwiftUI `LazyVGrid` with `.adaptive` / `.flexible` columns.',
    gotcha:
      'Never nest a `LazyColumn` or `LazyVerticalGrid` directly inside a vertically scrollable `Column`—Android throws an `IllegalStateException` for infinite height constraints.',
    moduleId: 'compose-fundamentals',
    miniCode: {
      swift: `LazyVGrid(columns: [GridItem(.adaptive(minimum: 150))]) {
    ForEach(photos) { PhotoTile(photo: $0) }
}`,
      kotlin: `LazyVerticalGrid(columns = GridCells.Adaptive(minSize = 150.dp)) {
    items(photos, key = { it.id }) { PhotoTile(photo = it) }
}`,
    },
  },
  {
    id: 'ui-modifiers',
    category: 'UI & Layout',
    concept: 'View Modifiers & Chaining Order',
    iosSwiftUI: '.padding().background().clipShape()',
    iosUIKit: 'UIView properties / CALayer',
    androidCompose: 'Modifier.padding().background().clip()',
    androidViews: 'XML android:padding / android:background',
    summary:
      'Just like SwiftUI view modifiers, Compose `Modifier` chains wrap sequentially from outside-in, so order changes visuals and touch targets.',
    gotcha:
      'Putting `.clickable {}` BEFORE `.padding(16.dp)` makes the padding area tappable (often desired for 48dp touch targets!); putting `.padding()` first shrinks the clickable area.',
    moduleId: 'compose-fundamentals',
    miniCode: {
      swift: `Text("Save")
    .padding(12)
    .background(Color.blue)
    .clipShape(RoundedRectangle(cornerRadius: 8))`,
      kotlin: `Text(
    text = "Save",
    modifier = Modifier
        .clip(RoundedCornerShape(8.dp))
        .background(MaterialTheme.colorScheme.primary)
        .padding(12.dp),
)`,
    },
  },
  {
    id: 'ui-theming',
    category: 'UI & Layout',
    concept: 'Design System Tokens & Dark Mode',
    iosSwiftUI: 'Color("Brand") + @Environment(\\.colorScheme)',
    iosUIKit: 'UIColor dynamicProvider + UITraitCollection',
    androidCompose: 'MaterialTheme.colorScheme / typography + isSystemInDarkTheme()',
    androidViews: 'res/values-night/colors.xml + Theme.Material3.*',
    summary:
      '`MaterialTheme` injects `colorScheme`, `typography`, and `shapes` down the tree via `CompositionLocal`, switching palettes cleanly for dark mode and Android 12+ Dynamic Color.',
    gotcha:
      'Avoid hardcoding `Color.White` or `Color.Black`—use semantic roles (`MaterialTheme.colorScheme.surface`, `onSurface`) so Dark Mode and Material You dynamic themes work automatically.',
    moduleId: 'compose-fundamentals',
    miniCode: {
      swift: `Text("Header")
    .font(.title2)
    .foregroundStyle(.primary)`,
      kotlin: `Text(
    text = "Header",
    style = MaterialTheme.typography.titleLarge,
    color = MaterialTheme.colorScheme.onSurface,
)`,
    },
  },
  {
    id: 'ui-previews',
    category: 'UI & Layout',
    concept: 'Live Canvas Design Previews',
    iosSwiftUI: '#Preview { MyView() }',
    iosUIKit: '#Preview { MyViewController() }',
    androidCompose: '@Preview / @PreviewLightDark',
    androidViews: 'XML Layout Editor + tools:text="..."',
    summary:
      'Annotate zero-arg wrapper Composables with `@Preview` (or `@PreviewLightDark`, `@PreviewFontScale`) to render live interactive previews in Android Studio.',
    gotcha:
      'Preview functions cannot accept a `hiltViewModel()` or non-default parameters—split screens into a stateful `Route` and stateless `Screen(state, onEvent)` so `Screen` is trivially previewable.',
    moduleId: 'compose-fundamentals',
    miniCode: {
      swift: `#Preview("Dark") {
    ProfileRow(name: "Alex", role: "iOS SWE")
        .preferredColorScheme(.dark)
}`,
      kotlin: `@PreviewLightDark
@Composable
private fun ProfileRowPreview() {
    AppTheme { ProfileRow(name = "Alex", role = "Android SWE") }
}`,
    },
  },

  // ============================================================================
  // 4. State & Reactivity (6 entries)
  // ============================================================================
  {
    id: 'state-local',
    category: 'State & Reactivity',
    concept: 'Local Ephemeral UI State',
    iosSwiftUI: '@State private var count = 0',
    iosUIKit: 'Instance property + manual UI update',
    androidCompose: 'var count by remember { mutableIntStateOf(0) }',
    androidViews: 'Field in View/Fragment + onSaveInstanceState',
    summary:
      '`remember` caches a value in the Composition slot table across recompositions, while `mutableStateOf` notifies Compose to recompose readers when mutated.',
    gotcha:
      'Forgetting `remember` around `mutableStateOf(0)` resets the value on every recomposition; and remember that `remember` does NOT survive rotation (use `rememberSaveable` for that).',
    moduleId: 'state-recomposition',
    miniCode: {
      swift: `@State private var expanded = false
Button("Toggle") { expanded.toggle() }`,
      kotlin: `var expanded by remember { mutableStateOf(false) }
Button(onClick = { expanded = !expanded }) { Text("Toggle") }`,
    },
  },
  {
    id: 'state-binding',
    category: 'State & Reactivity',
    concept: 'Two-Way Binding / State Hoisting',
    iosSwiftUI: '@Binding var text: String ($text)',
    iosUIKit: 'Delegate / closure callback',
    androidCompose: 'State hoisting: (value: T, onValueChange: (T) -> Unit)',
    androidViews: 'TextWatcher / OnCheckedChangeListener',
    summary:
      'Compose intentionally has no `@Binding` wrapper—instead it uses explicit Unidirectional Data Flow state hoisting: pass immutable `value` down and `onValueChange` lambda up.',
    gotcha:
      'If you pass a `TextField(value = text, onValueChange = {})` with an empty lambda, typing does nothing—Compose TextFields do not mutate internal text unless you update state.',
    moduleId: 'state-recomposition',
    miniCode: {
      swift: `struct SearchBar: View {
    @Binding var query: String
    var body: some View { TextField("Search", text: $query) }
}`,
      kotlin: `@Composable
fun SearchBar(query: String, onQueryChange: (String) -> Unit) {
    OutlinedTextField(value = query, onValueChange = onQueryChange)
}`,
    },
  },
  {
    id: 'state-observable-vm',
    category: 'State & Reactivity',
    concept: 'Observable Screen State Holder',
    iosSwiftUI: '@Observable class / ObservableObject',
    iosUIKit: 'ViewModel + Combine CurrentValueSubject',
    androidCompose: 'ViewModel + StateFlow<UiState>',
    androidViews: 'ViewModel + StateFlow / LiveData',
    summary:
      'Android’s `ViewModel` survives screen rotation and exposes a single `StateFlow<UiState>` collected in Compose via `collectAsStateWithLifecycle()`.',
    gotcha:
      'Never mutate a list inside `MutableStateFlow<MutableList<T>>`—`StateFlow` conflates equal references (`old == new`), so always emit a new immutable copy via `_uiState.update { it.copy(...) }`.',
    moduleId: 'state-recomposition',
    miniCode: {
      swift: `@Observable final class CounterVM {
    private(set) var count = 0
    func increment() { count += 1 }
}`,
      kotlin: `class CounterViewModel : ViewModel() {
    private val _count = MutableStateFlow(0)
    val count = _count.asStateFlow()
    fun increment() = _count.update { it + 1 }
}`,
    },
  },
  {
    id: 'state-derived',
    category: 'State & Reactivity',
    concept: 'Derived / Memoized Computed State',
    iosSwiftUI: 'Computed property (tracked by @Observable)',
    iosUIKit: 'Combine .map().removeDuplicates()',
    androidCompose: 'remember { derivedStateOf { ... } }',
    androidViews: 'Transformations.map / distinctUntilChanged()',
    summary:
      '`derivedStateOf` converts a rapidly changing Compose state (like scroll offset) into a lower-frequency boolean so your Composable only recomposes when the derived result actually flips.',
    gotcha:
      'Don’t wrap plain function parameters in `derivedStateOf` without keying `remember(param)`; `derivedStateOf` only observes Compose `State` objects read inside its lambda.',
    moduleId: 'state-recomposition',
    miniCode: {
      swift: `var showScrollToTop: Bool { firstVisibleIndex > 0 }`,
      kotlin: `val showScrollToTop by remember {
    derivedStateOf { listState.firstVisibleItemIndex > 0 }
}`,
    },
  },
  {
    id: 'state-side-effects',
    category: 'State & Reactivity',
    concept: 'Lifecycle-Scoped Async Side Effects',
    iosSwiftUI: '.task(id: query) { ... } / .onChange(of:)',
    iosUIKit: 'Task started in viewDidLoad, cancelled in deinit',
    androidCompose: 'LaunchedEffect(key) / DisposableEffect(key)',
    androidViews: 'viewLifecycleOwner.lifecycleScope.launch',
    summary:
      '`LaunchedEffect(key)` launches a coroutine tied to the Composable’s lifetime, automatically cancelling and relaunching whenever `key` changes—just like SwiftUI `.task(id:)`.',
    gotcha:
      'Never trigger network calls, analytics, or mutable state writes directly inside a Composable body—recomposition can run on any frame, in any order, or be skipped entirely.',
    moduleId: 'state-recomposition',
    miniCode: {
      swift: `ResultsList()
    .task(id: userId) {
        await viewModel.load(userId: userId)
    }`,
      kotlin: `LaunchedEffect(userId) {
    viewModel.load(userId)
}`,
    },
  },
  {
    id: 'state-environment',
    category: 'State & Reactivity',
    concept: 'Implicit Tree-Scoped Values',
    iosSwiftUI: '@Environment(\\.key) + .environment(\\.key, val)',
    iosUIKit: 'UITraitCollection',
    androidCompose: 'CompositionLocalProvider(LocalX provides val)',
    androidViews: 'Theme attributes (?attr/colorPrimary) / Context',
    summary:
      '`CompositionLocal` passes cross-cutting UI context (theme, `LocalContext`, `LocalDensity`, `LocalUriHandler`) implicitly down the Compose tree without prop-drilling.',
    gotcha:
      'Don’t abuse `CompositionLocal` as a service locator for ViewModels or Repositories—it hides dependencies and breaks `@Preview`. Use Hilt for DI and `CompositionLocal` for UI-tree ambient context.',
    moduleId: 'state-recomposition',
    miniCode: {
      swift: `@Environment(\\.openURL) private var openURL
Button("Docs") { openURL(docsURL) }`,
      kotlin: `val uriHandler = LocalUriHandler.current
Button(onClick = { uriHandler.openUri(docsUrl) }) {
    Text("Docs")
}`,
    },
  },

  // ============================================================================
  // 5. Concurrency (6 entries)
  // ============================================================================
  {
    id: 'conc-async-await',
    category: 'Concurrency',
    concept: 'Suspending Async Functions',
    iosSwiftUI: 'func fetch() async throws -> Item',
    iosUIKit: 'func fetch() async throws -> Item',
    androidCompose: 'suspend fun fetch(): Item',
    androidViews: 'suspend fun fetch(): Item',
    summary:
      'Kotlin `suspend fun` compiles to a lightweight state machine with cooperative suspension—conceptually identical to Swift `async` functions without needing `await` at every call site.',
    gotcha:
      'Kotlin has no checked `throws` keyword; suspending functions can throw runtime exceptions, and Android Studio marks suspension points with a gutter icon rather than an explicit `await` keyword.',
    moduleId: 'coroutines-flow',
    miniCode: {
      swift: `func fetchUser(id: String) async throws -> User {
    let data = try await api.getUser(id: id)
    return try decoder.decode(User.self, from: data)
}`,
      kotlin: `suspend fun fetchUser(id: String): User {
    val dto = api.getUser(id)
    return dto.toDomain()
}`,
    },
  },
  {
    id: 'conc-structured',
    category: 'Concurrency',
    concept: 'Structured Concurrency Scopes',
    iosSwiftUI: 'Task / withTaskGroup / async let',
    iosUIKit: 'Task / withTaskGroup / async let',
    androidCompose: 'viewModelScope.launch / coroutineScope + async',
    androidViews: 'lifecycleScope.launch / coroutineScope + async',
    summary:
      'Every coroutine runs inside a `CoroutineScope`; `coroutineScope { async { ... } }` runs sibling requests in parallel and cancels all children if any fails—matching Swift `async let` / `TaskGroup`.',
    gotcha:
      'Never use `GlobalScope.launch` (equivalent to an unmanaged `Task.detached` that leaks past screen dismissal). Always tie work to `viewModelScope` or `rememberCoroutineScope()`.',
    moduleId: 'coroutines-flow',
    miniCode: {
      swift: `async let profile = api.fetchProfile()
async let posts = api.fetchPosts()
return try await (profile, posts)`,
      kotlin: `coroutineScope {
    val profile = async { api.fetchProfile() }
    val posts = async { api.fetchPosts() }
    profile.await() to posts.await()
}`,
    },
  },
  {
    id: 'conc-dispatchers',
    category: 'Concurrency',
    concept: 'Thread & Dispatcher Selection',
    iosSwiftUI: '@MainActor / actor / Task.detached',
    iosUIKit: '@MainActor / DispatchQueue.global()',
    androidCompose: 'Dispatchers.Main / IO / Default + withContext()',
    androidViews: 'Dispatchers.Main / IO / Default + withContext()',
    summary:
      'Kotlin Coroutines switch thread pools explicitly with `withContext(Dispatchers.IO)` for blocking I/O and `Dispatchers.Default` for CPU-heavy parsing, while `viewModelScope` defaults to `Dispatchers.Main.immediate`.',
    gotcha:
      'Calling a blocking disk/network library inside `Dispatchers.Main` causes ANRs (Application Not Responding) even inside a `suspend fun`—make Repositories main-safe by wrapping blocking work in `withContext(ioDispatcher)`.',
    moduleId: 'coroutines-flow',
    miniCode: {
      swift: `let parsed = await Task.detached(priority: .userInitiated) {
    heavyParse(rawBytes)
}.value`,
      kotlin: `val parsed = withContext(Dispatchers.Default) {
    heavyParse(rawBytes)
}`,
    },
  },
  {
    id: 'conc-reactive-stream',
    category: 'Concurrency',
    concept: 'Cold & Hot Reactive Streams',
    iosSwiftUI: 'AsyncSequence / Combine Publisher',
    iosUIKit: 'Combine Publisher / CurrentValueSubject',
    androidCompose: 'Flow (cold) / StateFlow & SharedFlow (hot)',
    androidViews: 'Flow / StateFlow / legacy LiveData',
    summary:
      'A plain `Flow<T>` is cold (starts fresh per collector like `AsyncStream`), `StateFlow<T>` is a hot conflated state holder with a `.value` (like `CurrentValueSubject`), and `SharedFlow<T>` broadcasts events (like `PassthroughSubject`).',
    gotcha:
      '`StateFlow` always requires an initial value and skips consecutive structurally equal emissions (`distinctUntilChanged` built in), whereas `SharedFlow` has no initial value and replays 0 items by default.',
    moduleId: 'coroutines-flow',
    miniCode: {
      swift: `let subject = CurrentValueSubject<[Item], Never>([])
let stream = subject.values`,
      kotlin: `val cold: Flow<List<Item>> = dao.observeItems()
val hot: StateFlow<List<Item>> = cold.stateIn(
    viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList()
)`,
    },
  },
  {
    id: 'conc-lifecycle-collect',
    category: 'Concurrency',
    concept: 'Lifecycle-Aware Stream Collection',
    iosSwiftUI: '.task { for await x in stream {} }',
    iosUIKit: 'Combine .store(in:) / Task cancelled in viewWillDisappear',
    androidCompose: 'flow.collectAsStateWithLifecycle()',
    androidViews: 'viewLifecycleOwner.repeatOnLifecycle(STARTED)',
    summary:
      'Pauses upstream Flow collection automatically when the app moves to the background (`ON_STOP`) and resumes on foreground (`ON_START`), saving battery and network resources.',
    gotcha:
      'In Compose, `collectAsState()` keeps collecting while the app is backgrounded! Always prefer `collectAsStateWithLifecycle()` from `androidx.lifecycle:lifecycle-runtime-compose`.',
    moduleId: 'coroutines-flow',
    miniCode: {
      swift: `.task {
    for await state in viewModel.states {
        self.state = state
    }
}`,
      kotlin: `// Compose:
val state by viewModel.uiState.collectAsStateWithLifecycle()
// Views Fragment:
viewLifecycleOwner.repeatOnLifecycle(Lifecycle.State.STARTED) {
    viewModel.uiState.collect(::render)
}`,
    },
  },
  {
    id: 'conc-cancellation',
    category: 'Concurrency',
    concept: 'Cooperative Cancellation Pitfall',
    iosSwiftUI: 'try Task.checkCancellation() / CancellationError',
    iosUIKit: 'try Task.checkCancellation() / CancellationError',
    androidCompose: 'ensureActive() / CancellationException',
    androidViews: 'ensureActive() / CancellationException',
    summary:
      'Both Swift Tasks and Kotlin Coroutines cancel cooperatively via a special exception (`CancellationError` / `CancellationException`) checked at suspension points or via `ensureActive()`.',
    gotcha:
      'Catching broad `catch (e: Exception)` or using `runCatching {}` inside a `suspend fun` swallows `CancellationException`, breaking structured concurrency! Always rethrow `CancellationException`.',
    moduleId: 'coroutines-flow',
    miniCode: {
      swift: `do {
    try await sync()
} catch is CancellationError {
    throw CancellationError()
} catch { log(error) }`,
      kotlin: `try {
    sync()
} catch (e: CancellationException) {
    throw e // NEVER swallow cancellation!
} catch (e: Exception) { log(e) }`,
    },
  },

  // ============================================================================
  // 6. Navigation (6 entries)
  // ============================================================================
  {
    id: 'nav-stack',
    category: 'Navigation',
    concept: 'Navigation Stack & Controller',
    iosSwiftUI: 'NavigationStack(path:) + .navigationDestination',
    iosUIKit: 'UINavigationController (push/pop)',
    androidCompose: 'NavHost + rememberNavController()',
    androidViews: 'FragmentContainerView + nav_graph.xml',
    summary:
      '`NavHost` renders the active destination in a declarative graph driven by `NavController`, supporting `popUpTo` and `launchSingleTop` stack operations.',
    gotcha:
      'Do not pass `NavController` down into leaf screens—pass navigation callbacks (`onOpenDetail: (String) -> Unit`) so Composables stay decoupled and previewable.',
    moduleId: 'navigation-deeplinks',
    miniCode: {
      swift: `NavigationStack(path: $path) {
    FeedView { path.append(Route.detail($0)) }
        .navigationDestination(for: Route.self) { ... }
}`,
      kotlin: `NavHost(navController, startDestination = Feed) {
    composable<Feed> {
        FeedScreen(onOpen = { navController.navigate(Detail(it)) })
    }
    composable<Detail> { DetailScreen() }
}`,
    },
  },
  {
    id: 'nav-routes',
    category: 'Navigation',
    concept: 'Type-Safe Route Arguments',
    iosSwiftUI: 'Hashable enum Route + NavigationPath',
    iosUIKit: 'Coordinator method args / VC initializer',
    androidCompose: '@Serializable route + backStackEntry.toRoute<T>()',
    androidViews: 'Navigation Safe Args (*Directions / *Args)',
    summary:
      'Navigation Compose 2.8+ replaces string URI templates with `@Serializable` Kotlin objects and data classes, extracted via `toRoute<T>()` in Composables or `SavedStateHandle`.',
    gotcha:
      'Route arguments are saved in an Android `Bundle` (~1 MB Binder limit) for process death restoration—pass lightweight IDs, never whole domain models or bitmaps.',
    moduleId: 'navigation-deeplinks',
    miniCode: {
      swift: `enum Route: Hashable { case detail(id: String) }
path.append(Route.detail(id: "42"))`,
      kotlin: `@Serializable data class Detail(val id: String)
// Inside composable<Detail> { entry ->
val args = entry.toRoute<Detail>()
// Or in ViewModel: savedStateHandle.toRoute<Detail>()`,
    },
  },
  {
    id: 'nav-tabs',
    category: 'Navigation',
    concept: 'Bottom Tab Bar & Multi-Back-Stack',
    iosSwiftUI: 'TabView + Tab { NavigationStack { ... } }',
    iosUIKit: 'UITabBarController + per-tab UINavigationController',
    androidCompose: 'Scaffold(bottomBar = { NavigationBar {} })',
    androidViews: 'BottomNavigationView + setupWithNavController()',
    summary:
      'Material 3 `NavigationBar` inside `Scaffold.bottomBar` pairs with `popUpTo + saveState = true + restoreState = true` to maintain independent back stacks per tab.',
    gotcha:
      'Forgetting `saveState = true`, `restoreState = true`, and `launchSingleTop = true` when switching tabs either wipes tab history or stacks endless duplicate tabs on Back.',
    moduleId: 'navigation-deeplinks',
    miniCode: {
      swift: `TabView(selection: $tab) {
    FeedTab().tabItem { Label("Feed", systemImage: "house") }
    ProfileTab().tabItem { Label("Me", systemImage: "person") }
}`,
      kotlin: `navController.navigate(tabRoute) {
    popUpTo(navController.graph.findStartDestination().id) {
        saveState = true
    }
    launchSingleTop = true
    restoreState = true
}`,
    },
  },
  {
    id: 'nav-sheets',
    category: 'Navigation',
    concept: 'Modal Bottom Sheets',
    iosSwiftUI: '.sheet(item:) + .presentationDetents([.medium, .large])',
    iosUIKit: 'UISheetPresentationController (detents)',
    androidCompose: 'ModalBottomSheet + rememberModalBottomSheetState()',
    androidViews: 'BottomSheetDialogFragment',
    summary:
      'Compose `ModalBottomSheet` is composed conditionally from state and handles scrim tap, swipe-down, and System Back via `onDismissRequest`.',
    gotcha:
      'To animate a programmatic close button smoothly, call `scope.launch { sheetState.hide() }.invokeOnCompletion { showSheet = false }` rather than flipping `showSheet = false` abruptly.',
    moduleId: 'navigation-deeplinks',
    miniCode: {
      swift: `.sheet(isPresented: $showFilters) {
    FilterSheet().presentationDetents([.medium, .large])
}`,
      kotlin: `if (showFilters) {
    ModalBottomSheet(onDismissRequest = { showFilters = false }) {
        FilterSheet()
    }
}`,
    },
  },
  {
    id: 'nav-back',
    category: 'Navigation',
    concept: 'System Back & Predictive Back',
    iosSwiftUI: '.interactiveDismissDisabled() + toolbar Back',
    iosUIKit: 'UIAdaptivePresentationControllerDelegate',
    androidCompose: 'BackHandler(enabled = ...) / PredictiveBackHandler',
    androidViews: 'OnBackPressedDispatcher.addCallback(viewLifecycleOwner)',
    summary:
      'Android’s universal System Back gesture pops routes, closes sheets, and exits apps; intercept it reactively using `BackHandler(enabled = condition)`.',
    gotcha:
      'Never leave `BackHandler(enabled = true)` permanently enabled with an `if` inside the lambda—doing so breaks Android 14+ Predictive Back preview animations.',
    moduleId: 'navigation-deeplinks',
    miniCode: {
      swift: `EditorView()
    .interactiveDismissDisabled(hasUnsavedDraft)`,
      kotlin: `BackHandler(enabled = hasUnsavedDraft) {
    showDiscardDialog = true
}`,
    },
  },
  {
    id: 'nav-deeplinks',
    category: 'Navigation',
    concept: 'Universal Links / Verified Deep Links',
    iosSwiftUI: '.onOpenURL + apple-app-site-association',
    iosUIKit: 'scene(_:continue:) + Associated Domains',
    androidCompose: 'navDeepLink<Route>(basePath) + assetlinks.json',
    androidViews: '<intent-filter android:autoVerify="true"> + <deepLink>',
    summary:
      'Android App Links verify HTTPS ownership via `/.well-known/assetlinks.json` + `autoVerify="true"` and route straight into typed `NavHost` destinations with a synthetic back stack.',
    gotcha:
      'If `assetlinks.json` is missing your Play App Signing SHA-256 fingerprint (distinct from your local debug keystore!), Android falls back to opening the URL in Chrome.',
    moduleId: 'navigation-deeplinks',
    miniCode: {
      swift: `.onOpenURL { url in
    router.handle(universalLink: url)
}`,
      kotlin: `composable<Detail>(
    deepLinks = listOf(
        navDeepLink<Detail>(basePath = "https://example.com/items")
    ),
) { /* backStackEntry.toRoute<Detail>() populated automatically */ }`,
    },
  },

  // ============================================================================
  // 7. Legacy Views & Interop (6 entries)
  // ============================================================================
  {
    id: 'legacy-layout-system',
    category: 'Legacy Views & Interop',
    concept: 'Constraint Layouts & Type-Safe Outlets',
    iosSwiftUI: 'N/A (uses UIKit interop)',
    iosUIKit: 'Auto Layout (NSLayoutConstraint) + Storyboard/XIB',
    androidCompose: 'Modifier + Row/Column/ConstraintLayout-Compose',
    androidViews: 'ConstraintLayout XML + ViewBinding',
    summary:
      'Legacy Android screens define UI in XML `ConstraintLayout` files and access views safely via auto-generated `ViewBinding` classes instead of `findViewById`.',
    gotcha:
      'In XML `ConstraintLayout`, `android:layout_width="0dp"` does NOT mean zero width—it means `MATCH_CONSTRAINT` (stretch between Start and End anchors).',
    moduleId: 'legacy-views-interop',
    miniCode: {
      swift: `titleLabel.leadingAnchor.constraint(
    equalTo: avatar.trailingAnchor, constant: 12
).isActive = true`,
      kotlin: `// XML: layout_width="0dp", constraintStart_toEndOf="@id/avatar"
// Kotlin with ViewBinding:
binding.titleText.text = user.name`,
    },
  },
  {
    id: 'legacy-fragment',
    category: 'Legacy Views & Interop',
    concept: 'Child View Controllers vs. Fragments',
    iosSwiftUI: 'Child View / NavigationStack destination',
    iosUIKit: 'Child UIViewController',
    androidCompose: 'Composable NavHost destination (no Fragments!)',
    androidViews: 'Fragment + viewLifecycleOwner + nullable _binding',
    summary:
      'A `Fragment` acts like a modular `UIViewController`, except Android destroys its View hierarchy while keeping the Fragment object alive on the back stack.',
    gotcha:
      'Always clear `_binding = null` in `onDestroyView()` and observe Flows/LiveData on `viewLifecycleOwner` (never `this`)—otherwise every back-stack return leaks Views and duplicates collectors.',
    moduleId: 'legacy-views-interop',
    miniCode: {
      swift: `override func viewDidLoad() {
    super.viewDidLoad()
    bindViewModel()
}`,
      kotlin: `override fun onViewCreated(view: View, savedInstanceState: Bundle?) {
    _binding = ProfileBinding.bind(view)
    viewLifecycleOwner.lifecycleScope.launch { /* repeatOnLifecycle */ }
}
override fun onDestroyView() { super.onDestroyView(); _binding = null }`,
    },
  },
  {
    id: 'legacy-diffing-list',
    category: 'Legacy Views & Interop',
    concept: 'Diffable High-Performance Lists',
    iosSwiftUI: 'List / LazyVStack with Identifiable',
    iosUIKit: 'UICollectionViewDiffableDataSource + NSDiffableDataSourceSnapshot',
    androidCompose: 'LazyColumn(items(..., key = { it.id }))',
    androidViews: 'RecyclerView + ListAdapter + DiffUtil.ItemCallback',
    summary:
      '`ListAdapter` diffs snapshots asynchronously using `areItemsTheSame` (identity) and `areContentsTheSame` (equality)—the exact UIKit `DiffableDataSource` mental model.',
    gotcha:
      '`adapter.submitList(list)` no-ops if you mutate a `MutableList` in place and pass the same reference! Always submit a fresh immutable `List` copy, and never call `notifyDataSetChanged()`.',
    moduleId: 'legacy-views-interop',
    miniCode: {
      swift: `var snapshot = NSDiffableDataSourceSnapshot<Section, Article>()
snapshot.appendSections([.main])
snapshot.appendItems(articles)
dataSource.apply(snapshot, animatingDifferences: true)`,
      kotlin: `object Diff : DiffUtil.ItemCallback<Article>() {
    override fun areItemsTheSame(a: Article, b: Article) = a.id == b.id
    override fun areContentsTheSame(a: Article, b: Article) = a == b
}
adapter.submitList(articles.toList())`,
    },
  },
  {
    id: 'legacy-new-in-old',
    category: 'Legacy Views & Interop',
    concept: 'Hosting Declarative UI in Legacy Views',
    iosSwiftUI: 'UIHostingController (SwiftUI inside UIKit)',
    iosUIKit: 'UIHostingController + addChild()',
    androidCompose: 'ComposeView + setContent {}',
    androidViews: 'ComposeView in XML + DisposeOnViewTreeLifecycleDestroyed',
    summary:
      '`ComposeView` embeds any `@Composable` inside an XML layout or `Fragment`, letting both legacy XML and Compose observe the exact same `ViewModel` during incremental migration.',
    gotcha:
      'Inside a `Fragment`, ALWAYS call `setViewCompositionStrategy(DisposeOnViewTreeLifecycleDestroyed)` on your `ComposeView` so the Composition disposes in `onDestroyView()`.',
    moduleId: 'legacy-views-interop',
    miniCode: {
      swift: `let host = UIHostingController(rootView: BannerView(vm: vm))
addChild(host)
view.addSubview(host.view)
host.didMove(toParent: self)`,
      kotlin: `composeView.setViewCompositionStrategy(
    ViewCompositionStrategy.DisposeOnViewTreeLifecycleDestroyed
)
composeView.setContent {
    AppTheme { BannerCard(viewModel) }
}`,
    },
  },
  {
    id: 'legacy-old-in-new',
    category: 'Legacy Views & Interop',
    concept: 'Wrapping Legacy Views in Declarative UI',
    iosSwiftUI: 'UIViewRepresentable (makeUIView / updateUIView)',
    iosUIKit: 'UIView / MKMapView / WKWebView',
    androidCompose: 'AndroidView(factory, update, onRelease)',
    androidViews: 'Custom android.view.View subclass',
    summary:
      '`AndroidView` embeds any legacy Android `View` (WebView, MapView, ExoPlayer) inside Compose with 1-to-1 lifecycle hooks matching `UIViewRepresentable`.',
    gotcha:
      'Do not read frequently changing Compose state inside `factory`—`factory` runs only once! Read reactive state inside `update` so Compose pushes updates to the existing `View` instance.',
    moduleId: 'legacy-views-interop',
    miniCode: {
      swift: `struct WebBridge: UIViewRepresentable {
    let url: URL
    func makeUIView(context: Context) -> WKWebView { WKWebView() }
    func updateUIView(_ v: WKWebView, context: Context) {
        v.load(URLRequest(url: url))
    }
}`,
      kotlin: `AndroidView(
    factory = { ctx -> WebView(ctx) },
    update = { webView -> webView.loadUrl(url) },
    onRelease = { webView -> webView.destroy() },
)`,
    },
  },
  {
    id: 'legacy-resources',
    category: 'Legacy Views & Interop',
    concept: 'Localized Strings, Plurals & Assets',
    iosSwiftUI: 'String(localized:) / Localizable.xcstrings / Asset Catalog',
    iosUIKit: 'NSLocalizedString / UIImage(named:)',
    androidCompose: 'stringResource(R.string.x) / painterResource(R.drawable.y)',
    androidViews: 'getString(R.string.x) / @string/x in XML',
    summary:
      'Android compiles `res/values/strings.xml` and `res/drawable/` into strongly typed `R.*` integer IDs, with automatic locale/density/dark-mode overrides via folder qualifiers.',
    gotcha:
      'Never call `context.getString(...)` inside a `ViewModel` and cache the resulting `String` across locale changes—pass resource IDs or `UiText` wrappers and resolve in the UI layer.',
    moduleId: 'legacy-views-interop',
    miniCode: {
      swift: `Text("welcome_user \\(name)") // String Catalog`,
      kotlin: `Text(stringResource(R.string.welcome_user, name))`,
    },
  },

  // ============================================================================
  // 8. Architecture & DI (6 entries)
  // ============================================================================
  {
    id: 'arch-udf',
    category: 'Architecture & DI',
    concept: 'Unidirectional Data Flow (UDF / MVI)',
    iosSwiftUI: '@Observable MVVM / TCA Store (State + Action)',
    iosUIKit: 'MVVM + Combine Input/Output',
    androidCompose: 'ViewModel + StateFlow<UiState> + event lambdas',
    androidViews: 'ViewModel + StateFlow<UiState> + Fragment render()',
    summary:
      'State flows down as one immutable `UiState` sealed interface; user actions flow up as ViewModel methods; one-off effects (like Snackbars) are modeled as consumed state fields.',
    gotcha:
      'Using a `SharedFlow` or `Channel` for navigation/snackbar events can silently drop events during an Activity rotation—model transient UI events inside `UiState` with a consume callback.',
    moduleId: 'architecture-di',
    miniCode: {
      swift: `enum State { case loading, loaded([Item]), error(String) }
// UI reads vm.state, calls vm.refresh()`,
      kotlin: `sealed interface UiState {
    data object Loading : UiState
    data class Loaded(val items: List<Item>) : UiState
}
// UI collects viewModel.uiState, calls viewModel.onRefresh()`,
    },
  },
  {
    id: 'arch-di-container',
    category: 'Architecture & DI',
    concept: 'Compile-Time Dependency Injection',
    iosSwiftUI: 'Protocol DI / @Environment / swift-dependencies',
    iosUIKit: 'AppContainer / Swinject / Factory',
    androidCompose: 'Hilt / Dagger 2 (@HiltAndroidApp, hiltViewModel())',
    androidViews: 'Hilt / Dagger 2 (@AndroidEntryPoint, by viewModels())',
    summary:
      'Hilt generates your entire dependency graph at compile time via KSP—catching missing bindings or cycles during compilation with zero reflection overhead.',
    gotcha:
      'OS-instantiated classes (`Activity`, `Fragment`, `Service`) cannot use `@Inject constructor`; they require `@AndroidEntryPoint` on the class (and `@HiltAndroidApp` on `Application`).',
    moduleId: 'architecture-di',
    miniCode: {
      swift: `struct FeedRoute: View {
    @Environment(AppContainer.self) var deps
    var body: some View { FeedScreen(vm: deps.makeFeedVM()) }
}`,
      kotlin: `@Composable
fun FeedRoute(vm: FeedViewModel = hiltViewModel()) {
    val state by vm.uiState.collectAsStateWithLifecycle()
    FeedScreen(state)
}`,
    },
  },
  {
    id: 'arch-di-bindings',
    category: 'Architecture & DI',
    concept: 'Binding Interfaces & 3rd-Party Types',
    iosSwiftUI: 'Container registration closure',
    iosUIKit: 'Container registration closure',
    androidCompose: '@Module + @Binds (owned) vs @Provides (3rd-party)',
    androidViews: '@Module + @Binds (owned) vs @Provides (3rd-party)',
    summary:
      'Use abstract `@Binds` to wire an interface to your `@Inject`-annotated implementation; use `@Provides` when constructing third-party classes like `Retrofit` or `RoomDatabase`.',
    gotcha:
      'You cannot mix abstract `@Binds` methods and instance `@Provides` methods in the same non-companion Hilt `@Module`—split them into separate `abstract class` and `object` modules.',
    moduleId: 'architecture-di',
    miniCode: {
      swift: `container.register(AuthRepo.self) { LiveAuthRepo(api: $0.api) }`,
      kotlin: `@Module @InstallIn(SingletonComponent::class)
abstract class RepoModule {
    @Binds @Singleton
    abstract fun bindAuth(impl: LiveAuthRepo): AuthRepo
}`,
    },
  },
  {
    id: 'arch-di-scopes',
    category: 'Architecture & DI',
    concept: 'DI Component Scopes & Lifetimes',
    iosSwiftUI: 'Singleton / Scene-scoped / View-scoped',
    iosUIKit: 'Singleton / Coordinator-scoped / VC-scoped',
    androidCompose: '@Singleton / @ActivityRetainedScoped / @ViewModelScoped',
    androidViews: '@Singleton / @ActivityScoped / @FragmentScoped',
    summary:
      'Hilt binds object lifetimes directly to Android components: unscoped (new each time), `@ViewModelScoped` (per screen VM), `@ActivityRetainedScoped` (survives rotation), `@Singleton` (app process).',
    gotcha:
      'Don’t annotate everything `@Singleton`! Unscoped stateless classes (like UseCases) avoid `DoubleCheck` synchronization locks and let memory be garbage-collected immediately.',
    moduleId: 'architecture-di',
    miniCode: {
      swift: `// Container holds lazy singleton vs factory per screen
lazy var cache = ImageCache()
func makeUseCase() -> FetchFeedUseCase { .init(cache: cache) }`,
      kotlin: `@Singleton class ImageCache @Inject constructor()
// Unscoped: created fresh per injection
class FetchFeedUseCase @Inject constructor(val cache: ImageCache)`,
    },
  },
  {
    id: 'arch-persistence',
    category: 'Architecture & DI',
    concept: 'Local Key-Value & Relational Storage',
    iosSwiftUI: '@AppStorage / UserDefaults + SwiftData',
    iosUIKit: 'UserDefaults + Core Data / SQLite',
    androidCompose: 'Jetpack DataStore (Preferences/Proto) + Room',
    androidViews: 'SharedPreferences (legacy) / DataStore + Room',
    summary:
      'Jetpack `DataStore` replaces blocking `SharedPreferences` with async Flow-backed key-value storage; `Room` is Android’s compile-time verified SQLite ORM returning reactive `Flow<List<T>>`.',
    gotcha:
      'Avoid legacy `SharedPreferences` on the main thread (it can block UI frames on disk I/O); migrate to `DataStore`, and verify every Room `@Query` at compile time.',
    moduleId: 'architecture-di',
    miniCode: {
      swift: `@Query(sort: \\Article.createdAt) var articles: [Article]`,
      kotlin: `@Dao interface ArticleDao {
    @Query("SELECT * FROM articles ORDER BY createdAt DESC")
    fun observeAll(): Flow<List<ArticleEntity>>
}`,
    },
  },
  {
    id: 'arch-modules',
    category: 'Architecture & DI',
    concept: 'Multi-Module Package Boundaries',
    iosSwiftUI: 'SwiftPM Package.swift targets + internal/public import',
    iosUIKit: 'SwiftPM / Xcode Frameworks',
    androidCompose: 'Gradle :feature:api & :feature:impl + implementation()',
    androidViews: 'Gradle :feature:api & :feature:impl + implementation()',
    summary:
      'Split large apps into pure-Kotlin `:domain`, shared `:core:*`, and `:feature:<name>:api` / `:impl` Gradle modules so feature edits never recompile sibling features.',
    gotcha:
      'Use `implementation(...)` by default instead of `api(...)` in `build.gradle.kts`—exposing everything via `api(...)` leaks transitive dependencies and destroys incremental build caching.',
    moduleId: 'architecture-di',
    miniCode: {
      swift: `.target(name: "FeedImpl", dependencies: ["FeedAPI", "CoreDomain"])`,
      kotlin: `dependencies {
    api(project(":feature:feed:api"))
    implementation(project(":core:domain")) // hidden from consumers
}`,
    },
  },

  // ============================================================================
  // 9. Testing & Tooling (6 entries)
  // ============================================================================
  {
    id: 'test-async-unit',
    category: 'Testing & Tooling',
    concept: 'Deterministic Async Unit Testing',
    iosSwiftUI: 'Swift Testing @Test func ...() async',
    iosUIKit: 'XCTestCase async throws / XCTestExpectation',
    androidCompose: 'runTest + StandardTestDispatcher + MainDispatcherRule',
    androidViews: 'runTest + StandardTestDispatcher + MainDispatcherRule',
    summary:
      '`runTest` installs a virtual clock so `delay()` completes instantly, while `MainDispatcherRule` substitutes `Dispatchers.Main` on the local JVM (`src/test/`).',
    gotcha:
      '`StandardTestDispatcher` queues coroutines instead of executing eagerly—call `advanceUntilIdle()` or `runCurrent()` before asserting post-load state, which makes testing intermediate `Loading` states trivial.',
    moduleId: 'testing-tooling',
    miniCode: {
      swift: `@MainActor @Test func loadsFeed() async {
    let vm = FeedViewModel(repo: FakeRepo())
    await vm.load()
    #expect(vm.items.count == 1)
}`,
      kotlin: `@Test fun loadsFeed() = runTest {
    val vm = FeedViewModel(FakeRepo())
    advanceUntilIdle()
    assertEquals(1, vm.uiState.value.items.size)
}`,
    },
  },
  {
    id: 'test-streams',
    category: 'Testing & Tooling',
    concept: 'Testing Reactive State Streams',
    iosSwiftUI: 'AsyncSequence iterator / Combine sink',
    iosUIKit: 'Combine sink + XCTestExpectation',
    androidCompose: 'Turbine: flow.test { awaitItem() }',
    androidViews: 'Turbine: flow.test { awaitItem() }',
    summary:
      'Cash App’s Turbine library turns `StateFlow` and `Flow` testing into sequential `awaitItem()` assertions with automatic subscription cleanup and clear failure diffs.',
    gotcha:
      'Calling `flow.toList()` on a hot `StateFlow` hangs forever because `StateFlow` never completes! Always use Turbine’s `flow.test { ... }` or `backgroundScope.launch` + `first()`.',
    moduleId: 'testing-tooling',
    miniCode: {
      swift: `var iter = vm.states.makeAsyncIterator()
#expect(await iter.next() == .loading)`,
      kotlin: `vm.uiState.test {
    assertEquals(UiState.Loading, awaitItem())
    repo.emit(items)
    assertEquals(UiState.Content(items), awaitItem())
}`,
    },
  },
  {
    id: 'test-ui-tree',
    category: 'Testing & Tooling',
    concept: 'UI Testing & Accessibility Selectors',
    iosSwiftUI: 'XCUITest + .accessibilityIdentifier("id")',
    iosUIKit: 'XCUITest + accessibilityIdentifier',
    androidCompose: 'createComposeRule() + Modifier.testTag("id")',
    androidViews: 'Espresso onView(withId(R.id.btn))',
    summary:
      'Compose UI tests mount a single `@Composable` in isolation via `createComposeRule()` and query the Semantics Tree (`onNodeWithText`, `onNodeWithTag`)—even on the JVM with Robolectric.',
    gotcha:
      'Prefer `onNodeWithText` and `onNodeWithContentDescription` over `Modifier.testTag` whenever possible so your UI tests automatically guard TalkBack accessibility labels.',
    moduleId: 'testing-tooling',
    miniCode: {
      swift: `let btn = app.buttons["submit_btn"]
XCTAssertTrue(btn.isEnabled)
btn.tap()`,
      kotlin: `composeRule.onNodeWithTag("submit_btn")
    .assertIsEnabled()
    .performClick()`,
    },
  },
  {
    id: 'test-inspector',
    category: 'Testing & Tooling',
    concept: 'Visual Hierarchy & Jank Debugging',
    iosSwiftUI: 'Xcode View Debugger + SwiftUI Instruments',
    iosUIKit: 'Xcode View Hierarchy Debugger + Time Profiler',
    androidCompose: 'Layout Inspector (Recomposition Counts) + Perfetto',
    androidViews: 'Layout Inspector + Android Studio Profiler',
    summary:
      'Android Studio’s Layout Inspector renders the live 3D view/Compose tree with real-time Recomposition and Skip counts right beside every Composable node.',
    gotcha:
      'Always benchmark Compose scroll smoothness on a release/minified build (with R8 + Baseline Profiles)—debug builds disable key optimizations and feel artificially slower.',
    moduleId: 'testing-tooling',
    miniCode: {
      swift: `// SwiftUI debug helper inside body:
let _ = Self._printChanges()`,
      kotlin: `// Android Studio Layout Inspector → Show Recomposition Counts
// Or log per-composition in debug builds:
SideEffect { Log.d("Recompose", "FeedRow recomposed") }`,
    },
  },
  {
    id: 'test-logging',
    category: 'Testing & Tooling',
    concept: 'Structured Logging & Console Filtering',
    iosSwiftUI: 'OSLog Logger(subsystem:category:) + Xcode Console',
    iosUIKit: 'OSLog Logger + Xcode Console',
    androidCompose: 'android.util.Log / Timber + Logcat queries',
    androidViews: 'android.util.Log / Timber + Logcat queries',
    summary:
      'Logcat pairs with `Log.d(TAG, ...)` or Jake Wharton’s `Timber.d(...)` and supports fast structured queries like `package:mine level:error tag:FeedVM` that survive app restarts.',
    gotcha:
      'Plain `Log.d()` stays compiled into release APKs unless stripped via ProGuard/R8 rules; prefer `Timber` planted only in `BuildConfig.DEBUG` to avoid leaking PII in production logs.',
    moduleId: 'testing-tooling',
    miniCode: {
      swift: `let log = Logger(subsystem: "com.app", category: "Feed")
log.debug("Loaded \\(items.count) items")`,
      kotlin: `// Logcat filter: package:mine tag:FeedVM level:debug
Timber.tag("FeedVM").d("Loaded %d items", items.size)`,
    },
  },
  {
    id: 'test-build',
    category: 'Testing & Tooling',
    concept: 'Build System, Version Catalogs & Variants',
    iosSwiftUI: 'SwiftPM Package.swift + Xcode Schemes/.xcconfig',
    iosUIKit: 'Xcode Targets + Schemes + .xcconfig / Bazel',
    androidCompose: 'Gradle build.gradle.kts + libs.versions.toml / Bazel',
    androidViews: 'Gradle build.gradle.kts + Build Variants / Bazel',
    summary:
      'Gradle `settings.gradle.kts` (workspace), `build.gradle.kts` (module target), and `gradle/libs.versions.toml` (central Version Catalog) power Build Types × Product Flavors = Build Variants.',
    gotcha:
      'Always run `./gradlew` (the checked-in Gradle Wrapper) with targeted module tasks like `./gradlew :feature:feed:testDebugUnitTest` instead of rebuilding `:app` on every edit.',
    moduleId: 'testing-tooling',
    miniCode: {
      swift: `// Run targeted SwiftPM tests from CLI:
// swift test --filter FeedFeatureTests`,
      kotlin: `// Run targeted JVM unit tests for one module via Gradle Wrapper:
// ./gradlew :feature:feed:testDebugUnitTest`,
    },
  },
];
