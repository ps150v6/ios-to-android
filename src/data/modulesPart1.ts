import type { LessonModule } from '../types';

export const MODULES_PART_1: LessonModule[] = [
  // =========================================================================
  // MODULE 1: KOTLIN FOR SWIFT ENGINEERS
  // =========================================================================
  {
    id: 'kotlin-for-swift',
    number: 1,
    title: 'Kotlin for Swift Engineers',
    shortTitle: 'Kotlin for Swift Devs',
    subtitle:
      'Reference-by-default data classes, sealed hierarchies, DSL receiver lambdas, and GC vs. ARC memory traps.',
    track: 'compose-core',
    estimatedMinutes: 18,
    iosAnalogueSummary:
      'Swift structs, associated-value enums, optionals, trailing closures & ARC → Kotlin data classes, sealed interfaces, scope functions, receiver lambdas & ART GC',
    keyTakeaways: [
      'Kotlin has no value-type structs: data classes are heap-allocated reference types that emulate value semantics via immutability and .copy().',
      'val makes a reference read-only (like Swift let on a class), NOT deeply immutable like Swift let on a struct—never expose or mutate MutableList inside state.',
      'sealed interface + data object + exhaustive when with automatic smart casting is Kotlin’s direct counterpart to Swift enums with associated values.',
      'Function literals with receiver (T.() -> Unit) power Jetpack Compose scopes and Gradle Kotlin DSLs—replacing Swift @resultBuilder ceremony.',
      'ART’s tracing GC collects reference cycles automatically (no [weak self] everywhere), but leaking an Activity or Context into a GC root is Android’s #1 memory leak.',
    ],
    sections: [
      {
        id: 'value-vs-reference',
        heading: 'Value vs. Reference Semantics: No structs in Kotlin',
        paragraphs: [
          'Syntactically, Kotlin feels uncannily close to Swift—type inference, non-null by default, trailing lambdas, extension functions. The single biggest mental-model trap hiding beneath that familiarity is memory semantics: Kotlin targets the JVM and Android Runtime (ART), where every user-defined object is a heap-allocated reference type. Aside from single-property @JvmInline value class wrappers, Kotlin has no equivalent to Swift’s stack-allocated, copy-on-write struct.',
          'Because of this, Kotlin’s val keyword behaves like Swift’s let on a class—never like let on a struct. Declaring val items = mutableListOf("a") freezes the pointer, not the object behind it. Calling items.add("b") compiles cleanly and silently mutates shared state across every holder of that reference. Worse, Kotlin’s List<T> interface is only a read-only view, not an immutable guarantee: a MutableList<T> is a subtype of List<T>, so passing a MutableList behind a List parameter can still mutate underneath Jetpack Compose and break recomposition tracking.',
          'To get Swift-like value semantics in Kotlin, model state as a data class with val properties, use structural equality (== calls .equals(), while === checks pointer identity), and produce modified states with the compiler-generated .copy(...) method. Note that .copy() is a shallow copy—nested collections still need new immutable snapshots (e.g., list + newItem or kotlinx.collections.immutable).',
        ],
        bulletPoints: [
          {
            label: 'val vs. Swift let',
            detail:
              'Swift let on a struct guarantees deep immutability across the value tree. Kotlin val only prevents reassigning the reference—identical to Swift let on a reference-type class.',
          },
          {
            label: 'data class + .copy()',
            detail:
              'Synthesizes equals(), hashCode(), toString(), componentN() destructuring, and shallow .copy(). Unlike Swift struct assignment, assigning b = a aliases the same heap object until you call .copy().',
          },
          {
            label: '== vs. ===',
            detail:
              'Kotlin == calls structural .equals() (null-safe!). Pointer identity uses ===, just like Swift’s === for class instances.',
          },
          {
            label: 'List<T> is read-only, not immutable',
            detail:
              'MutableList<T> inherits from List<T>. For true immutability guarantees in UI state, create defensive copies (.toList()) or use ImmutableList<T> from kotlinx.collections.immutable.',
          },
        ],
        callout: {
          kind: 'gotcha',
          title: 'val Does NOT Mean Deeply Immutable',
          body: 'If you put a MutableList inside a data class val property and call state.tags.add("urgent"), the reference to the list and data class never changes. StateFlow conflation and Compose smart skipping will both see oldState == newState as true and silently drop your UI update.',
        },
        comparison: {
          id: 'kotlin-data-vs-swift-struct',
          title: 'Value Semantics: Swift struct vs. Kotlin data class',
          caption:
            'Swift copies on mutation automatically via CoW; Kotlin relies on read-only val fields, structural ==, and explicit .copy().',
          ios: {
            swiftUI: {
              label: 'Swift 6',
              filename: 'DraftMessage.swift',
              code: `struct DraftMessage: Equatable {
    let id: String
    var body: String
    var recipients: [String]
}

func appendRecipient(to draft: DraftMessage) -> DraftMessage {
    var updated = draft          // Value copy (CoW on mutation)
    updated.recipients.append("alex@google.com")
    // draft.recipients is untouched!
    assert(draft != updated)     // Structural Equatable check
    return updated
}`,
            },
          },
          android: {
            compose: {
              label: 'Kotlin 2.x',
              filename: 'DraftMessage.kt',
              code: `data class DraftMessage(
    val id: String,
    val body: String,
    val recipients: List<String>, // Read-only interface, NOT CoW
)

fun appendRecipient(draft: DraftMessage): DraftMessage {
    val alias = draft             // Reference alias, NOT a copy!
    val updated = draft.copy(     // Shallow copy with new list
        recipients = draft.recipients + "alex@google.com"
    )
    check(alias === draft)        // Same heap reference
    check(draft != updated)       // Structural equals() via !=
    return updated
}`,
            },
          },
          annotations: [
            {
              id: 'val-ref-struct',
              iosLines: [1, 5],
              androidLines: [1, 5],
              title: 'Heap data class vs. Value struct',
              explanation:
                'Swift structs give you copy-on-write value semantics for free. Kotlin data classes are heap reference types; declare every field as val and avoid MutableList properties in state models.',
            },
            {
              id: 'val-ref-copy',
              iosLines: [8, 9],
              androidLines: [8, 11],
              title: 'Explicit .copy() & New Collection Allocation',
              explanation:
                'Assigning val alias = draft only copies the pointer. Instead of mutating in place, call .copy(...) and use the + operator to produce a new List instance.',
            },
            {
              id: 'val-ref-eq',
              iosLines: [11, 11],
              androidLines: [12, 13],
              title: 'Structural == vs. Referential ===',
              explanation:
                'Kotlin == and != invoke generated structural equals() safely even on nulls; === compares object identity on the heap.',
            },
          ],
        },
      },
      {
        id: 'sum-types-when',
        heading: 'Sum Types & Exhaustive Matching',
        paragraphs: [
          'Swift developers lean heavily on enums with associated values for UI state machines, network results, and navigation actions. Kotlin’s regular enum class cannot hold per-case associated data of different types. Instead, Kotlin models sum types with sealed interface (preferred in Kotlin 2.x) or sealed class.',
          'Think of a sealed interface as a closed algebraic hierarchy whose direct subtypes must all live in the same package and module. Every case is a first-class type: parameterless states use data object (introduced in Kotlin 1.9 for clean toString() and structural equality), while states with payloads use data class. Because each case is a real type, you can pass FeedState.Loaded directly to a helper function without re-switching!',
          'Kotlin’s when replaces Swift’s switch—with two ergonomic upgrades. First, when is an expression that returns a value directly, so return when (state) { ... } is idiomatic everywhere. Second, checking is FeedState.Loaded automatically smart-casts state to FeedState.Loaded within that branch—no case let .loaded(items): ceremony required.',
        ],
        bulletPoints: [
          {
            label: 'sealed interface vs. sealed class',
            detail:
              'Prefer sealed interface by default: subtypes can implement multiple sealed hierarchies and avoid extra superclass constructor overhead. Use sealed class only when every subtype shares constructor state or protected helpers.',
          },
          {
            label: 'data object for singleton cases',
            detail:
              'Plain object prints ugly memory hashes like FeedState$Loading@4a5c12. data object synthesizes clean toString() ("Loading"), equals(), and hashCode().',
          },
          {
            label: 'Exhaustiveness without else',
            detail:
              'Using when as an expression over a sealed hierarchy makes missing branches a compile error. Avoid adding a catch-all else branch—it defeats exhaustiveness when someone adds a new state later.',
          },
          {
            label: 'Smart casting caveats',
            detail:
              'The Kotlin compiler only smart-casts immutable local vals or private non-open vals. For a mutable var property (which another thread could change), bind it to a local val first.',
          },
        ],
        callout: {
          kind: 'mental-model',
          title: 'sealed interface Is Stronger Than Swift enum in One Key Way',
          body: 'In Swift, an enum case like .loaded([Item]) is not a standalone type—you can’t write func render(_ state: FeedState.Loaded). In Kotlin, FeedState.Loaded IS a real class, so you can pass narrowed states directly into child Composables and unit tests.',
        },
        comparison: {
          id: 'sealed-vs-swift-enum',
          title: 'State Machines: Swift enum vs. Kotlin sealed interface',
          caption:
            'Use data object for stateless cases, data class for payloads, and exhaustive expression-bodied when with smart casts.',
          ios: {
            swiftUI: {
              label: 'Swift 6',
              filename: 'FeedState.swift',
              code: `enum FeedState: Equatable {
    case loading
    case empty(filter: String)
    case loaded(items: [String], isRefreshing: Bool)
    case error(message: String)
}

func statusBanner(for state: FeedState) -> String {
    switch state {
    case .loading:
        return "Loading feed…"
    case let .empty(filter):
        return "No results for \\(filter)"
    case let .loaded(items, isRefreshing):
        return isRefreshing ? "Updating…" : "\\(items.count) items"
    case let .error(message):
        return "Failed: \\(message)"
    }
}`,
            },
          },
          android: {
            compose: {
              label: 'Kotlin 2.x',
              filename: 'FeedState.kt',
              code: `sealed interface FeedState {
    data object Loading : FeedState
    data class Empty(val filter: String) : FeedState
    data class Loaded(
        val items: List<String>,
        val isRefreshing: Boolean = false,
    ) : FeedState
    data class Error(val message: String) : FeedState
}

fun statusBanner(state: FeedState): String = when (state) {
    FeedState.Loading -> "Loading feed…"
    is FeedState.Empty -> "No results for \${state.filter}"
    is FeedState.Loaded ->
        if (state.isRefreshing) "Updating…" else "\${state.items.size} items"
    is FeedState.Error -> "Failed: \${state.message}"
}`,
            },
          },
          annotations: [
            {
              id: 'sealed-data-object',
              iosLines: [1, 6],
              androidLines: [1, 9],
              title: 'sealed interface + data object / data class',
              explanation:
                'Every Swift enum case maps to a nested data object (stateless singleton) or data class (associated payload) implementing the sealed interface.',
            },
            {
              id: 'sealed-when-expr',
              iosLines: [8, 10],
              androidLines: [11, 12],
              title: 'Expression-Bodied when',
              explanation:
                'Kotlin functions can return a when expression directly with =, and every branch is checked for compile-time exhaustiveness.',
            },
            {
              id: 'sealed-smart-cast',
              iosLines: [12, 17],
              androidLines: [13, 16],
              title: 'Automatic Smart Casting',
              explanation:
                'Checking is FeedState.Loaded automatically narrows state to FeedState.Loaded on the right-hand side—you read state.items directly without destructuring bindings.',
            },
          ],
        },
      },
      {
        id: 'nullability-scopes-dsl-gc',
        heading: 'Nullability, Scope Functions, DSL Lambdas & ART GC',
        paragraphs: [
          'Optionals translate cleanly: Swift’s ?. and ?? become Kotlin’s ?. and ?: (the Elvis operator). Because return and throw are expressions of type Nothing in Kotlin, val user = currentUser ?: return replaces Swift’s guard let user = currentUser else { return } in a single line. Avoid !! just as you avoid force-unwrapping ! in Swift.',
          'Two Kotlin idioms appear in nearly every Android file: scope functions (let, apply, also, run) and function literals with receiver (T.() -> Unit). Scope functions differ along just two axes: whether the context object is referenced as this or it, and whether the call returns the context object or the lambda’s last expression. Function literals with receiver let a lambda execute as if it were an extension method on T—this is the exact mechanism powering Jetpack Compose’s ColumnScope.() -> Unit, Material 3 builders, and Gradle’s Kotlin DSL.',
          'Finally, calibrate your memory-management instincts. Swift uses deterministic ARC (Automatic Reference Counting), where two objects pointing to each other leak forever unless one captures [weak self]. Android’s ART runtime uses a tracing, generational Garbage Collector: cyclic references between unreachable objects are collected automatically, so you do NOT need [weak self] on every callback or coroutine. Instead, Android’s lethal leak pattern is pinning a short-lived Activity, Fragment View, or Context inside a long-lived GC root—such as an object singleton, companion object, static field, or ViewModel.',
        ],
        bulletPoints: [
          {
            label: 'Elvis ?: return == Swift guard let',
            detail:
              'val id = args.userId ?: return early-exits cleanly and smart-casts id to non-null String for the rest of the function.',
          },
          {
            label: 'Scope function cheat sheet',
            detail:
              'apply (this → returns receiver): object configuration. also (it → returns receiver): side effects/logging. let (it → returns result): null-safe transform. run (this → returns result): scoped computation.',
          },
          {
            label: 'T.() -> Unit receiver lambdas',
            detail:
              'Inside a lambda typed as ColumnScope.() -> Unit, calling Modifier.weight(1f) resolves against the implicit this: ColumnScope receiver—no explicit parameter needed.',
          },
          {
            label: 'object & companion object',
            detail:
              'object declares a thread-safe lazy singleton. companion object replaces Swift static members and factories, and can even implement interfaces.',
          },
          {
            label: 'ART GC vs. ARC leaks',
            detail:
              'Reference cycles don’t leak on Android, so skip WeakReference boilerplate in closures. Never pass an Activity Context into a ViewModel or singleton—use applicationContext if a Context is truly needed.',
          },
        ],
        callout: {
          kind: 'pro-tip',
          title: 'Forget [weak self], Guard Your GC Roots',
          body: 'iOS engineers often sprinkle WeakReference into Kotlin lambdas out of habit—usually pure noise on ART. Instead, audit every reference held by ViewModels, object singletons, and long-lived Flows: holding a single TextView or Activity there pins the entire window’s View hierarchy in RAM across rotations.',
        },
        comparison: {
          id: 'dsl-scope-memory',
          title: 'Nullability, Receiver DSLs, Singletons & Memory Safety',
          caption:
            'Elvis early returns replace guard let; receiver lambdas power Compose & builders; ART GC eliminates [weak self] ceremony.',
          ios: {
            swiftUI: {
              label: 'Swift 6',
              filename: 'RequestBuilder.swift',
              code: `final class AnalyticsClient {
    static let shared = AnalyticsClient() // Singleton

    func trackClick(userId: String?, onDone: @escaping () -> Void) {
        guard let id = userId else { return }
        var req = URLRequest(url: endpoint)
        req.httpMethod = "POST"
        req.setValue(id, forHTTPHeaderField: "X-User")

        // ARC: [weak self] required to prevent retain cycles
        session.dataTask(with: req) { [weak self] _, _, _ in
            self?.logCompletion(id)
            onDone()
        }.resume()
    }
}`,
            },
          },
          android: {
            compose: {
              label: 'Kotlin 2.x',
              filename: 'RequestBuilder.kt',
              code: `class AnalyticsClient private constructor() {
    companion object {
        val shared = AnalyticsClient() // Replaces static let
    }

    fun trackClick(userId: String?, onDone: () -> Unit) {
        val id = userId ?: return      // Idiomatic guard let
        val req = RequestBuilder().apply {
            method = "POST"            // this: RequestBuilder
            header("X-User", id)       // Receiver DSL lambda
        }.also { logRequest(it) }      // Side effect, returns req

        // ART GC collects cycles; no [weak self] needed here.
        // Still: NEVER capture an Activity/View in a singleton!
        enqueue(req) {
            logCompletion(id)
            onDone()
        }
    }
}`,
            },
          },
          annotations: [
            {
              id: 'dsl-companion',
              iosLines: [2, 2],
              androidLines: [2, 4],
              title: 'companion object vs. static',
              explanation:
                'Kotlin has no static keyword inside classes. Use companion object for class-level factories/constants, or top-level declarations / object singletons.',
            },
            {
              id: 'dsl-elvis-scope',
              iosLines: [5, 8],
              androidLines: [7, 11],
              title: 'Elvis Early Return + apply/also Scope Functions',
              explanation:
                '?: return mirrors Swift guard let. apply configures an object using implicit this and returns the configured object; also runs a side effect with it and passes the object through.',
            },
            {
              id: 'dsl-gc',
              iosLines: [10, 14],
              androidLines: [13, 18],
              title: 'ART GC vs. ARC [weak self]',
              explanation:
                'Tracing GC frees unreachable cycles automatically, so closures don’t need [weak self]. The real danger on Android is capturing a short-lived Activity or View inside a long-lived singleton or coroutine.',
            },
          ],
        },
      },
    ],
    checkIn: [
      {
        id: 'm1-q1-val-mutability',
        prompt:
          'You write the following Kotlin UI state class and update function. What happens at compile time and runtime?',
        codeSnippet: {
          language: 'kotlin',
          code: `data class CartState(val items: MutableList<String>)

fun addItem(state: CartState) {
    state.items.add("Pixel 9")
}`,
        },
        options: [
          'Compile error: val properties cannot be mutated, just like Swift let on a struct.',
          'Compiles and mutates the shared list in place, risking missed Compose recompositions and StateFlow conflation bugs.',
          'Compiles, and Kotlin automatically performs copy-on-write on state.items before appending.',
          'Throws UnsupportedOperationException at runtime because data class fields are frozen.',
        ],
        correctIndex: 1,
        explanation:
          'In Kotlin, val only makes the reference read-only—not the underlying heap object. state.items.add(...) compiles and mutates the list in place, leaving the CartState reference unchanged so StateFlow and Compose can skip updating the UI. Always use read-only List<T> / ImmutableList<T> and copy(items = state.items + "Pixel 9").',
      },
      {
        id: 'm1-q2-smart-cast',
        prompt:
          'Why does the Kotlin compiler reject smart-casting `this.currentState.items` inside a `when (currentState)` if `currentState` is a mutable `var` property on a class?',
        options: [
          'Kotlin only supports smart casting with sealed class, not sealed interface.',
          'Another thread or custom getter could mutate the var property between the `is` check and the property access.',
          'when expressions cannot perform smart casts unless an explicit else branch is provided.',
          'Smart casting only works on primitive types and nullable Strings.',
        ],
        correctIndex: 1,
        explanation:
          'Because a mutable var property can be reassigned concurrently (or via a getter side effect) after the type check succeeds, the compiler refuses to guarantee the cast remains valid. Bind it to a local immutable val (`when (val state = currentState)`) to unlock smart casting.',
      },
      {
        id: 'm1-q3-scope-return',
        prompt:
          'What is the inferred type and value of `result` in the Kotlin snippet below?',
        codeSnippet: {
          language: 'kotlin',
          code: `val result = StringBuilder("Hello").apply {
    append(", Android")
    length
}`,
        },
        options: [
          'Int with value 15 (the last expression in the lambda).',
          'String with value "Hello, Android".',
          'StringBuilder containing "Hello, Android" (apply always returns the receiver).',
          'Unit, because append() does not return a String.',
        ],
        correctIndex: 2,
        explanation:
          'apply always returns the receiver object itself (StringBuilder), ignoring the lambda’s last expression (length). If you wanted the last expression returned (Int = 15), you would use run { ... } instead.',
      },
      {
        id: 'm1-q4-gc-vs-arc',
        prompt:
          'Which scenario causes a real memory leak on Android’s ART garbage collector?',
        options: [
          'Two Node data objects hold strong references to each other after their parent list is discarded.',
          'A lambda passed to a short-lived button onClick references `this` without WeakReference.',
          'An `object` singleton stores a reference to an `Activity` context to show toasts later.',
          'A local coroutine inside a function captures a data class instance in its closure.',
        ],
        correctIndex: 2,
        explanation:
          'ART uses a tracing GC, so unreachable reference cycles (Option A) are collected automatically. However, an `object` singleton is a permanent GC root for the process lifetime—storing an Activity there pins the entire Activity and its View hierarchy in memory even after it is destroyed on rotation or back navigation.',
      },
    ],
  },

  // =========================================================================
  // MODULE 2: LIFECYCLE, CONFIG CHANGES & PROCESS DEATH
  // =========================================================================
  {
    id: 'lifecycle-process-death',
    number: 2,
    title: 'Lifecycle, Config Changes & Process Death',
    shortTitle: 'Lifecycle & Process Death',
    subtitle:
      'Why screen rotation destroys your Activity, how lifecycles map to UIKit/SwiftUI, and what survives OS process kills.',
    track: 'compose-core',
    estimatedMinutes: 22,
    iosAnalogueSummary:
      'UIViewController lifecycle, viewWillTransition(to:) & @SceneStorage → Activity recreation, ViewModel retention, rememberSaveable & SavedStateHandle',
    keyTakeaways: [
      'By default, configuration changes (rotation, dark mode, foldable unfold, locale, font scale) completely destroy and recreate your Activity.',
      'onStart/onStop mark visibility (critical for multi-window/PiP); onResume/onPause mark foreground interactive focus.',
      'ViewModel survives configuration changes in memory via ViewModelStore, but is wiped out by OS background Process Death.',
      'rememberSaveable and SavedStateHandle serialize small state (IDs, queries, tab index) to a Bundle so it survives BOTH rotation and OS Process Death.',
      'Never store large object graphs in SavedStateHandle or rememberSaveable—the Binder IPC limit is 1MB process-wide (TransactionTooLargeException).',
    ],
    sections: [
      {
        id: 'config-changes-shock',
        heading: 'The #1 Mental-Model Shock: Configuration Changes',
        paragraphs: [
          'On iOS, rotating the device, toggling Dark Mode, resizing an iPad Split View pane, or changing Dynamic Type never destroys your UIViewController. UIKit calls viewWillTransition(to:with:) or traitCollectionDidChange(_:), and SwiftUI simply re-evaluates body with updated @Environment values. All properties on your view controller and @State values stay untouched in memory.',
          'On Android, the default contract is radically different: a configuration change (screen rotation, dark/light theme switch, foldable screen unfold, multi-window resize, locale or font-scale change) completely tears down the current Activity—firing onPause → onStop → onDestroy—and instantiates a brand-new Activity instance via onCreate → onStart → onResume. Android historically designed this so the resource system can reload qualifier-specific assets (res/values-night, res/layout-sw600dp, localized strings) cleanly from scratch.',
          'It is tempting for iOS engineers to declare android:configChanges="orientation|screenSize|..." in AndroidManifest.xml to make Android behave like iOS. Resist doing that as a crutch: even if you opt out of Activity recreation for rotation in a single-activity Compose app, you STILL must survive OS Process Death (where the entire process is killed in the background and recreated later). Designing around ViewModel + SavedStateHandle + rememberSaveable solves both.',
        ],
        bulletPoints: [
          {
            label: 'Activity properties vanish on rotation',
            detail:
              'Any var stored directly on an Activity—or inside plain Compose remember { mutableStateOf(...) }—is destroyed and re-initialized when the Activity recreates.',
          },
          {
            label: 'Foldables & ChromeOS make config changes routine',
            detail:
              'Even portrait-locked apps hit configuration changes on dark-mode toggle, font-size changes, foldable unfolds, and split-screen resizing.',
          },
          {
            label: 'ViewModel is the in-memory raft',
            detail:
              'Jetpack ViewModel lives in a ViewModelStore retained by the Activity’s NonConfigurationInstances across recreation—so network calls and UI state survive rotation uninterrupted.',
          },
        ],
        callout: {
          kind: 'gotcha',
          title: 'Plain remember Dies on Screen Rotation',
          body: 'Unlike SwiftUI @State (which stays alive across device rotation because the view hierarchy isn’t destroyed), Compose’s plain remember { mutableStateOf("") } lives inside the Composition owned by the Activity. Rotate the phone and it resets—use rememberSaveable for UI state or hoist it into a ViewModel.',
        },
        comparison: {
          id: 'config-change-vs-transition',
          title: 'Handling Rotation & Adaptive Layout Across Platforms',
          caption:
            'iOS keeps the same view controller/state alive on rotation; Android recreates the Activity while ViewModel and rememberSaveable preserve state.',
          ios: {
            swiftUI: {
              label: 'SwiftUI',
              filename: 'SearchScreen.swift',
              code: `struct SearchScreen: View {
    @Environment(\\.horizontalSizeClass) private var sizeClass
    @State private var query = ""          // Survives rotation!
    @State private var vm = SearchViewModel()

    var body: some View {
        let isWide = sizeClass == .regular
        Group {
            if isWide {
                HStack { SearchPane(query: $query); ResultsPane(vm: vm) }
            } else {
                VStack { SearchPane(query: $query); ResultsPane(vm: vm) }
            }
        }
    }
}`,
            },
            uiKit: {
              label: 'UIKit',
              filename: 'SearchViewController.swift',
              code: `final class SearchViewController: UIViewController {
    private var query = "" // Stays alive across rotation

    override func viewWillTransition(
        to size: CGSize,
        with coordinator: UIViewControllerTransitionCoordinator
    ) {
        super.viewWillTransition(to: size, with: coordinator)
        coordinator.animate { _ in
            self.updateLayout(isWide: size.width > 600)
        }
    }
}`,
            },
          },
          android: {
            compose: {
              label: 'Jetpack Compose',
              filename: 'SearchScreen.kt',
              code: `@Composable
fun SearchScreen(
    windowWidthDp: Int,
    viewModel: SearchViewModel = hiltViewModel(), // Survives rotation!
) {
    // plain remember dies on rotation; rememberSaveable survives!
    var query by rememberSaveable { mutableStateOf("") }
    val uiState by viewModel.uiState.collectAsStateWithLifecycle()

    if (windowWidthDp >= 600) {
        Row { SearchPane(query, { query = it }); ResultsPane(uiState) }
    } else {
        Column { SearchPane(query, { query = it }); ResultsPane(uiState) }
    }
}`,
            },
            views: {
              label: 'Android Views',
              filename: 'SearchActivity.kt',
              code: `class SearchActivity : AppCompatActivity() {
    // Retained across Activity destruction/recreation on rotation
    private val viewModel: SearchViewModel by viewModels()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        // Re-runs on EVERY rotation! Restore from Bundle or ViewModel.
        val restoredQuery = savedInstanceState?.getString("query").orEmpty()
        binding.searchInput.setText(restoredQuery)
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        outState.putString("query", binding.searchInput.text.toString())
    }
}`,
            },
          },
          annotations: [
            {
              id: 'cfg-vm-retention',
              iosLines: [3, 4],
              androidLines: [4, 7],
              title: 'State Retention Across Rotation',
              explanation:
                'SwiftUI @State survives rotation automatically. On Android, Activity recreation wipes local Composition memory, so use hiltViewModel()/viewModel() for business state and rememberSaveable for local UI state.',
            },
            {
              id: 'cfg-adaptive',
              iosLines: [2, 9],
              androidLines: [3, 10],
              title: 'Window Size Classes Instead of Orientation Checks',
              explanation:
                'Just like SwiftUI horizontalSizeClass, modern Android uses Material 3 WindowSizeClass (Compact < 600dp, Medium, Expanded) rather than hardcoding portrait vs. landscape.',
            },
          ],
        },
      },
      {
        id: 'lifecycle-mapping',
        heading: 'Mapping UIViewController & SwiftUI to Activity & Compose',
        paragraphs: [
          'Android’s Lifecycle is modeled as a finite state machine (INITIALIZED → CREATED → STARTED → RESUMED → DESTROYED) rather than a loose set of view controller callbacks. The most important distinction for iOS engineers is the gap between STARTED and RESUMED.',
          'When an Activity is STARTED (between onStart and onStop), it is visible on screen—even if another transparent dialog sits above it or the user is typing in the other half of a Split Screen window. When it is RESUMED (between onResume and onPause), it has active interactive focus. In multi-window and Picture-in-Picture (PiP), a video player stays visible in STARTED while paused from focus in onPause—so start/stop video playback and flow collection in STARTED, and reserve RESUMED/PAUSED for exclusive resources like the camera preview or microphone.',
          'In Jetpack Compose, you almost never override Activity lifecycle methods directly. Instead, use Compose-native lifecycle effects from androidx.lifecycle:lifecycle-runtime-compose—specifically LifecycleStartEffect and LifecycleResumeEffect (which guarantee paired cleanup blocks) plus DisposableEffect for entering/leaving the Composition.',
        ],
        bulletPoints: [
          {
            label: 'onCreate ↔ viewDidLoad',
            detail:
              'Runs once per Activity instance—which means initial launch AND every config change or process-death recreation. Set up setContent { ... } here.',
          },
          {
            label: 'onStart / onStop ↔ Visibility Boundary',
            detail:
              'Roughly analogous to viewWillAppear / viewDidDisappear, plus ScenePhase active/background transitions. Ideal boundary for collectAsStateWithLifecycle() and video playback.',
          },
          {
            label: 'onResume / onPause ↔ Interactive Focus',
            detail:
              'Analogous to gaining/losing foreground focus. Release exclusive hardware (camera, sensors) in onPause; keep onPause ultra-fast because the next Activity cannot resume until it returns.',
          },
          {
            label: 'onDestroy ↔ deinit (With a Caveat!)',
            detail:
              'Called on explicit finish() or config change, but Android is NOT guaranteed to call onDestroy() when killing a backgrounded process under memory pressure—never persist critical user data only in onDestroy().',
          },
        ],
        comparison: {
          id: 'lifecycle-hooks-comparison',
          title: 'Observing Lifecycle Events in SwiftUI/UIKit vs. Compose/Views',
          caption:
            'LifecycleStartEffect pairs setup with onStopOrDispose automatically, eliminating forgotten observer removals.',
          ios: {
            swiftUI: {
              label: 'SwiftUI',
              filename: 'LiveTickerView.swift',
              code: `struct LiveTickerView: View {
    @Environment(\\.scenePhase) private var scenePhase
    let ticker: MarketTicker

    var body: some View {
        TickerRow(price: ticker.price)
            .onAppear { ticker.connect() }
            .onDisappear { ticker.disconnect() }
            .onChange(of: scenePhase) { _, phase in
                if phase == .background {
                    ticker.pauseStream()
                } else if phase == .active {
                    ticker.resumeStream()
                }
            }
    }
}`,
            },
            uiKit: {
              label: 'UIKit',
              filename: 'LiveTickerViewController.swift',
              code: `final class LiveTickerViewController: UIViewController {
    override func viewWillAppear(_ animated: Bool) {
        super.viewWillAppear(animated)
        ticker.resumeStream()
    }

    override func viewDidDisappear(_ animated: Bool) {
        super.viewDidDisappear(animated)
        ticker.pauseStream()
    }
}`,
            },
          },
          android: {
            compose: {
              label: 'Jetpack Compose',
              filename: 'LiveTickerScreen.kt',
              code: `@Composable
fun LiveTickerScreen(ticker: MarketTicker) {
    // Runs on ON_START; cleanup runs on ON_STOP OR leaving composition
    LifecycleStartEffect(ticker) {
        ticker.resumeStream()
        onStopOrDispose {
            ticker.pauseStream()
        }
    }

    // Runs once when entering composition; cleans up on leave
    DisposableEffect(ticker) {
        ticker.connect()
        onDispose { ticker.disconnect() }
    }

    TickerRow(price = ticker.price)
}`,
            },
            views: {
              label: 'Android Views',
              filename: 'LiveTickerObserver.kt',
              code: `class LiveTickerActivity : AppCompatActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        lifecycle.addObserver(object : DefaultLifecycleObserver {
            override fun onStart(owner: LifecycleOwner) {
                ticker.resumeStream()
            }
            override fun onStop(owner: LifecycleOwner) {
                ticker.pauseStream()
            }
        })
    }
}`,
            },
          },
          annotations: [
            {
              id: 'lc-start-effect',
              iosLines: [9, 15],
              androidLines: [3, 9],
              title: 'LifecycleStartEffect vs. scenePhase',
              explanation:
                'LifecycleStartEffect handles both foreground/background transitions AND leaving the Compose tree via a single paired onStopOrDispose block.',
            },
            {
              id: 'lc-disposable',
              iosLines: [7, 8],
              androidLines: [11, 15],
              title: 'DisposableEffect vs. .onAppear / .onDisappear',
              explanation:
                'DisposableEffect keys on its arguments (re-running if ticker changes) and enforces a mandatory onDispose cleanup block at compile time.',
            },
          ],
        },
      },
      {
        id: 'lifecycle-simulator-section',
        heading: 'Interactive Lab: Lifecycle & Process Death Simulator',
        paragraphs: [
          'Use the interactive simulator below to trigger real Android OS events—Device Rotation (Configuration Change), Home/Background, and OS Process Death—and compare what happens to each state container side-by-side.',
          'Pay close attention to the split between Rotation and Process Death: ViewModel survives rotation cleanly in RAM, but when the OS kills your backgrounded process under memory pressure and the user returns from Recents, ONLY SavedStateHandle and rememberSaveable come back populated.',
        ],
        callout: {
          kind: 'mental-model',
          title: 'Two Separate Survival Tiers',
          body: 'Configuration Change survival is IN-MEMORY retention (ViewModelStore survives Activity teardown in the same process). Process Death survival is SERIALIZED restoration (the OS holds your Activity’s saved Bundle in system_server and hands it back to a fresh process on relaunch).',
        },
        playgroundId: 'lifecycle',
      },
      {
        id: 'survival-matrix-process-death',
        heading: 'Surviving Rotation vs. Surviving OS Process Death',
        paragraphs: [
          'On iOS, when Jetsam terminates your backgrounded app to reclaim RAM, tapping the app icon cold-launches from the root screen unless you specifically opt into NSUserActivity / @SceneStorage state restoration. On Android, process-death restoration is a first-class user expectation: if a user is three screens deep filling out a checkout form, switches to Gmail to grab a promo code, and Android kills your process, returning from Recents lands them right back on the checkout Activity with a freshly minted process and an empty ViewModel.',
          'To handle this cleanly without bloating memory, split your state across four tiers: (1) plain remember for ephemeral UI state (dropdown open, animation), (2) rememberSaveable for lightweight UI state that must survive rotation + process death (search text, selected tab, LazyListState scroll index), (3) ViewModel + StateFlow for in-memory screen state across rotation, and (4) SavedStateHandle (auto-injected into your ViewModel) + local persistence (Room/DataStore) for surviving process death.',
          'Watch the Bundle size limit: both rememberSaveable and SavedStateHandle serialize into a Binder IPC Bundle stored in the OS ActivityManager service. The Binder transaction buffer is capped at 1MB shared across your entire process—stuffing large lists or bitmaps into SavedStateHandle crashes with TransactionTooLargeException. Store only small keys (articleId, searchQuery, filterTab) in SavedStateHandle and reload full domain models from your Repository/DB.',
        ],
        bulletPoints: [
          {
            label: 'remember',
            detail:
              'Survives: Recomposition only. Dies on: Rotation & Process Death. Use for: ephemeral UI animation/focus state.',
          },
          {
            label: 'rememberSaveable',
            detail:
              'Survives: Recomposition, Rotation, AND Process Death (via Bundle/Saver). Keep payloads small primitives or @Parcelize structs.',
          },
          {
            label: 'ViewModel (plain MutableStateFlow)',
            detail:
              'Survives: Recomposition & Rotation (in RAM). Dies on: Process Death. Ideal for loaded screen data & active coroutines.',
          },
          {
            label: 'SavedStateHandle + Room/DataStore',
            detail:
              'Survives: EVERYTHING (Rotation + Process Death + cold launch for DB). Store tiny restoration keys in SavedStateHandle; reload full records from Repository.',
          },
        ],
        callout: {
          kind: 'pro-tip',
          title: 'Test Process Death in 2 Seconds',
          body: 'Background your app on the emulator, then run `adb shell am kill <package.name>` (or click "Terminate Application" in Android Studio’s Logcat toolbar), then tap your app in Recents. Your ViewModel is recreated from scratch with only SavedStateHandle intact—catch process-death crashes before QA does!',
        },
        comparison: {
          id: 'process-death-survival',
          title: 'Surviving OS Process Death: SavedStateHandle vs. @SceneStorage',
          caption:
            'Persist tiny query/ID keys in SavedStateHandle and derive full UI state reactively from your repository.',
          ios: {
            swiftUI: {
              label: 'SwiftUI',
              filename: 'FilterableFeedView.swift',
              code: `struct FilterableFeedView: View {
    // Persisted across scene termination by SwiftUI
    @SceneStorage("feed.query") private var query = ""
    @State private var viewModel = FeedViewModel()

    var body: some View {
        FeedContent(
            query: $query,
            items: viewModel.items
        )
        .task(id: query) {
            await viewModel.load(query: query)
        }
    }
}`,
            },
            uiKit: {
              label: 'UIKit',
              filename: 'FilterableFeedVC.swift',
              code: `final class FilterableFeedVC: UIViewController {
    private var query = ""

    override func encodeRestorableState(with coder: NSCoder) {
        super.encodeRestorableState(with: coder)
        coder.encode(query, forKey: "feed.query")
    }

    override func decodeRestorableState(with coder: NSCoder) {
        super.decodeRestorableState(with: coder)
        query = coder.decodeObject(forKey: "feed.query") as? String ?? ""
    }
}`,
            },
          },
          android: {
            compose: {
              label: 'Compose + ViewModel',
              filename: 'FeedViewModel.kt',
              code: `@HiltViewModel
class FeedViewModel @Inject constructor(
    private val savedStateHandle: SavedStateHandle,
    private val repo: FeedRepository,
) : ViewModel() {
    // Backed by OS Bundle: survives BOTH rotation & process death!
    val query: StateFlow<String> =
        savedStateHandle.getStateFlow(key = "feed.query", initialValue = "")

    // Re-queries repo automatically after process recreation
    val items: StateFlow<List<Article>> = query
        .flatMapLatest { q -> repo.observeArticles(q) }
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())

    fun onQueryChanged(newQuery: String) {
        savedStateHandle["feed.query"] = newQuery
    }
}`,
            },
            views: {
              label: 'Views + SavedStateHandle',
              filename: 'FeedFragment.kt',
              code: `class FeedFragment : Fragment(R.layout.fragment_feed) {
    private val viewModel: FeedViewModel by viewModels()

    override fun onViewCreated(view: View, savedInstanceState: Bundle?) {
        super.onViewCreated(view, savedInstanceState)
        // Same ViewModel + SavedStateHandle works identically in Views!
        binding.searchInput.doAfterTextChanged { text ->
            viewModel.onQueryChanged(text?.toString().orEmpty())
        }
    }
}`,
            },
          },
          annotations: [
            {
              id: 'pd-saved-handle',
              iosLines: [2, 3],
              androidLines: [6, 8],
              title: 'SavedStateHandle.getStateFlow() vs. @SceneStorage',
              explanation:
                'getStateFlow exposes a Bundle-backed StateFlow right inside your ViewModel—surviving both rotation and OS process kill while remaining testable in pure unit tests.',
            },
            {
              id: 'pd-derive',
              iosLines: [11, 13],
              androidLines: [10, 13],
              title: 'Store the Key, Reload the Data',
              explanation:
                'Only the tiny query String is stored in the Bundle. After process death, flatMapLatest automatically re-subscribes to the repository using the restored query.',
            },
          ],
        },
      },
    ],
    checkIn: [
      {
        id: 'm2-q1-rotation-remember',
        prompt:
          'A user types "coffee" into a TextField whose text is stored in `var query by remember { mutableStateOf("") }`, then rotates the phone from portrait to landscape (default Activity config). What happens?',
        options: [
          'The text "coffee" is preserved because remember works identically to SwiftUI @State.',
          'The Activity is destroyed and recreated, resetting `query` back to "".',
          'Compose throws an IllegalStateException because remember cannot hold Strings.',
          'The ViewModel automatically backs up remember variables into a Bundle.',
        ],
        correctIndex: 1,
        explanation:
          'By default, rotation triggers Activity destruction and recreation, tearing down the Composition and wiping plain remember state. Use rememberSaveable (or hoist into SavedStateHandle in a ViewModel) for user-entered UI state.',
      },
      {
        id: 'm2-q2-process-death',
        prompt:
          'Which pair of state holders survives BOTH a configuration change (rotation) AND an OS background Process Death?',
        options: [
          'Plain remember and a ViewModel MutableStateFlow',
          'Activity member properties and object singletons',
          'rememberSaveable and ViewModel’s SavedStateHandle',
          'ViewModel MutableStateFlow and GlobalScope',
        ],
        correctIndex: 2,
        explanation:
          'Plain ViewModel fields and singletons live only in RAM, so OS Process Death wipes them out. rememberSaveable and SavedStateHandle serialize state into the Activity’s SavedStateRegistry Bundle managed by the OS.',
      },
      {
        id: 'm2-q3-transaction-too-large',
        prompt:
          'To restore a feed instantaneously after process death, an engineer stores a `@Parcelize` list of 500 hydrated `Article` objects (~1.5 MB) in `SavedStateHandle`. What happens when the user backgrounds the app?',
        options: [
          'Android automatically spills oversized Bundles to SQLite on disk.',
          'The app crashes with TransactionTooLargeException when crossing the ~1 MB Binder IPC transaction limit.',
          'SavedStateHandle silently truncates the list to the first 50 items.',
          'Nothing—SavedStateHandle is stored in heap memory and has no size limit.',
        ],
        correctIndex: 1,
        explanation:
          'Saved instance state crosses a Binder IPC transaction to system_server, which shares a strict 1 MB transaction buffer per process. Store only lightweight identifiers/filters (e.g., categoryId, query) in SavedStateHandle and reload large datasets from Room or your repository.',
      },
      {
        id: 'm2-q4-start-vs-resume',
        prompt:
          'Your app plays a video and supports Android Split Screen & Picture-in-Picture (PiP). Which lifecycle boundary should control starting and stopping video playback?',
        options: [
          'onCreate / onDestroy, so the video never stops until the user closes the app.',
          'onResume / onPause, because playback must halt whenever the user taps the other Split Screen app.',
          'onStart / onStop (or LifecycleStartEffect), because the video remains visible in Split Screen/PiP while paused from input focus.',
          'onAttach / onDetach, matching UIViewController viewWillAppear.',
        ],
        correctIndex: 2,
        explanation:
          'In Split Screen or PiP, your Activity is visible (STARTED) even when another window has focus (causing onPause). Starting/stopping playback in onStart/onStop (LifecycleStartEffect) keeps video running while visible and stops it cleanly when obscured.',
      },
    ],
  },

  // =========================================================================
  // MODULE 3: JETPACK COMPOSE FUNDAMENTALS
  // =========================================================================
  {
    id: 'compose-fundamentals',
    number: 3,
    title: 'Jetpack Compose Fundamentals (vs. SwiftUI & UIKit)',
    shortTitle: 'Compose Fundamentals',
    subtitle:
      'Compiler-transformed @Composable functions, single-pass layout, outside-in Modifier chains, Lazy lists, and Slot APIs.',
    track: 'compose-core',
    estimatedMinutes: 24,
    iosAnalogueSummary:
      'SwiftUI View structs, ViewModifiers, VStack/HStack/ZStack, List & @ViewBuilder → @Composable functions, Modifier chains, Column/Row/Box, LazyColumn & Slot APIs',
    keyTakeaways: [
      '@Composable functions return Unit and emit UI nodes into the Slot Table via a Kotlin compiler plugin—no View protocol, no opaque `some View`, and no `AnyView` type erasure.',
      'Compose enforces single-pass measurement (measuring every child at most once), guaranteeing O(n) layout without Auto Layout constraint-solver ambiguity.',
      'Modifier order executes strictly outside-in AND replaces both Auto Layout constraints and gesture recognizers: .clickable().padding() has a larger tap target than .padding().clickable().',
      'Always pass key = { it.id } and contentType = { it.type } to LazyColumn items so Compose preserves item state and recycles compositions efficiently.',
      'Compose replaces SwiftUI @ViewBuilder and configuration booleans with Slot APIs (named `@Composable () -> Unit` lambdas like `topBar = { ... }`).',
    ],
    sections: [
      {
        id: 'composable-vs-swiftui-view',
        heading: '@Composable Functions vs. SwiftUI View Structs',
        paragraphs: [
          'SwiftUI models UI as a tree of value-type structs conforming to the View protocol, where body returns an opaque nested type (`some View`). When you branch with if/else or switch in SwiftUI, the compiler relies on `@ViewBuilder` to synthesize `_ConditionalContent<TrueContent, FalseContent>` wrappers so the static return type still matches.',
          'Jetpack Compose takes a completely different architectural path: UI components are plain Kotlin functions annotated with `@Composable` that return `Unit`. Instead of returning a tree of structs, the Compose Kotlin Compiler Plugin rewrites every `@Composable` function to accept hidden `$composer` and `$changed` parameters—much like `suspend` rewrites coroutines to pass a `Continuation`. Executing a `@Composable` function emits UI nodes directly into a flat gap-buffer data structure called the Slot Table.',
          'Because `@Composable` functions emit nodes rather than returning an opaque type, standard Kotlin control flow (`if`, `when`, `for`, early `return`) works naturally with zero `AnyView` type-erasure hacks. Watch one naming convention that surprises every iOS dev: `@Composable` functions that emit UI use **PascalCase** (`ProfileBadge(...)`), looking like constructors, while `@Composable` functions that return a value (`rememberScrollState()`, `stringResource(...)`) use **camelCase**.',
        ],
        bulletPoints: [
          {
            label: '@Composable is a function color',
            detail:
              'Just like `suspend` or Swift `async`, a `@Composable` function can only be called from another `@Composable` context—you cannot call a Composable directly inside an `onClick = { ... }` lambda.',
          },
          {
            label: 'PascalCase for UI-emitting functions',
            detail:
              'Kotlin lint enforces PascalCase for `Unit`-returning Composables (`UserAvatar(...)`) and camelCase for value-returning Composables (`rememberLazyListState()`).',
          },
          {
            label: 'No `some View` or `AnyView`',
            detail:
              'Because Composables emit into the Slot Table instead of encoding the view tree in the return type, heterogeneous conditionals and loops need zero type erasure.',
          },
        ],
        callout: {
          kind: 'mental-model',
          title: 'Think of @Composable Like `suspend` for UI',
          body: 'Both `@Composable` and `suspend` are compiler-enforced calling conventions that thread a hidden runtime context (`Composer` vs. `Continuation`) down the call stack. That’s why an `onClick` handler (non-composable) mutates state instead of calling a Composable directly.',
        },
        comparison: {
          id: 'composable-vs-view-struct',
          title: 'Component Authoring: SwiftUI View & UIKit vs. @Composable',
          caption:
            'Compose replaces struct + body: some View with a PascalCase @Composable function accepting Modifier as its first optional parameter.',
          ios: {
            swiftUI: {
              label: 'SwiftUI',
              filename: 'ProfileBadge.swift',
              code: `struct ProfileBadge: View {
    let name: String
    let role: String
    let isVerified: Bool

    var body: some View {
        HStack(spacing: 12) {
            VStack(alignment: .leading, spacing: 2) {
                Text(name).font(.headline)
                Text(role).font(.subheadline).foregroundStyle(.secondary)
            }
            Spacer()
            if isVerified {
                Image(systemName: "checkmark.seal.fill")
                    .foregroundStyle(.blue)
            }
        }
        .padding(12)
    }
}`,
            },
            uiKit: {
              label: 'UIKit',
              filename: 'ProfileBadgeView.swift',
              code: `final class ProfileBadgeView: UIView {
    private let nameLabel = UILabel()
    private let roleLabel = UILabel()
    private let badgeIcon = UIImageView(image: UIImage(systemName: "checkmark.seal.fill"))

    func configure(name: String, role: String, isVerified: Bool) {
        nameLabel.text = name
        roleLabel.text = role
        badgeIcon.isHidden = !isVerified
    }
    // + UIStackView setup & NSLayoutConstraint.activate([...])
}`,
            },
          },
          android: {
            compose: {
              label: 'Jetpack Compose',
              filename: 'ProfileBadge.kt',
              code: `@Composable
fun ProfileBadge(
    name: String,
    role: String,
    isVerified: Boolean,
    modifier: Modifier = Modifier,
) {
    Row(
        modifier = modifier.padding(12.dp),
        horizontalArrangement = Arrangement.spacedBy(12.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Column(modifier = Modifier.weight(1f)) {
            Text(text = name, style = MaterialTheme.typography.titleMedium)
            Text(
                text = role,
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
        if (isVerified) {
            Icon(
                imageVector = Icons.Rounded.Verified,
                contentDescription = "Verified",
                tint = MaterialTheme.colorScheme.primary,
            )
        }
    }
}`,
            },
          },
          annotations: [
            {
              id: 'comp-sig',
              iosLines: [1, 6],
              androidLines: [1, 7],
              title: 'PascalCase @Composable Function + Default Modifier',
              explanation:
                'No struct, no protocol conformance, no `some View`. Every reusable Composable takes `modifier: Modifier = Modifier` as its first optional parameter and applies it only to its root layout.',
            },
            {
              id: 'comp-spacer-weight',
              iosLines: [7, 12],
              androidLines: [8, 13],
              title: 'Modifier.weight(1f) Replaces Flexible Spacer()',
              explanation:
                'Compose’s Spacer(Modifier.width(8.dp)) is fixed-size by default! To push trailing content to the edge like SwiftUI Spacer(), apply Modifier.weight(1f) on the expanding child (or on a Spacer).',
            },
            {
              id: 'comp-a11y',
              iosLines: [13, 16],
              androidLines: [21, 27],
              title: 'Explicit contentDescription for TalkBack',
              explanation:
                'Compose Icon and Image require an explicit contentDescription parameter (pass null for purely decorative icons) so TalkBack accessibility is never forgotten.',
            },
          ],
        },
      },
      {
        id: 'layout-and-modifier-order',
        heading: 'Layout Primitives & Modifier Order Semantics',
        paragraphs: [
          'Core containers map 1-to-1 from SwiftUI: `Column` ↔ `VStack`, `Row` ↔ `HStack`, and `Box` ↔ `ZStack`. Under the hood, however, Compose enforces a strict **Single-Pass Measurement Rule**: every child node may be measured at most once during a layout pass. Unlike UIKit Auto Layout’s Cassowary constraint solver (or legacy Android XML’s multi-pass `RelativeLayout`), single-pass measurement guarantees linear $O(n)$ layout time even with deeply nested UI trees.',
          'The biggest day-to-day mental-model rule in Compose is **Modifier order**. A `Modifier` is an immutable, ordered linked list passed into a Composable and processed strictly **outside-in**. Crucially, `Modifier` handles everything that SwiftUI splits across layout modifiers and gestures—and everything UIKit splits across `NSLayoutConstraint`, `CALayer`, and `UITapGestureRecognizer`!',
          'That means swapping two lines completely changes geometry AND touch behavior: `Modifier.padding(16.dp).background(Blue)` creates an outer margin around a smaller blue box, whereas `Modifier.background(Blue).padding(16.dp)` creates a larger blue box with inner padding. Even more subtle: `Modifier.clickable { ... }.padding(16.dp)` makes the entire outer padded region tappable with a full-bleed ripple, while `.padding(16.dp).clickable { ... }` shrinks both the touch target and ripple inside the padding. Experiment directly in the Modifier Order Sandbox below!',
        ],
        bulletPoints: [
          {
            label: 'Arrangement vs. Alignment',
            detail:
              'Main axis = Arrangement (`verticalArrangement` in Column, `horizontalArrangement` in Row). Cross axis = Alignment (`horizontalAlignment` in Column, `verticalAlignment` in Row).',
          },
          {
            label: 'clip() BEFORE background() AND clickable()',
            detail:
              'To clip both the background fill and the Material touch ripple to rounded corners, put `.clip(RoundedCornerShape(12.dp))` BEFORE `.background(...)` and `.clickable { ... }`.',
          },
          {
            label: '48dp Minimum Touch Targets',
            detail:
              'Material components automatically expand touch targets to 48×48dp, but custom `Modifier.clickable` elements do not—always apply `.clickable()` outside `.padding()` or add `.sizeIn(minWidth = 48.dp, minHeight = 48.dp)`.',
          },
          {
            label: 'Scope-restricted modifiers',
            detail:
              'Modifiers like `.weight(1f)` only exist inside `RowScope`/`ColumnScope`, and `.align(Alignment.BottomEnd)` only exists inside `BoxScope`—enforced at compile time via receiver lambdas!',
          },
        ],
        callout: {
          kind: 'gotcha',
          title: 'Never Reuse the Incoming `modifier` Parameter Twice',
          body: 'Apply the passed-in `modifier` ONLY to the single root layout node of your Composable. Applying it to two children duplicates caller margins, click handlers, and test tags unpredictably. For internal child styling, always start fresh with `Modifier.<...>`.',
        },
        playgroundId: 'layout-modifier',
        comparison: {
          id: 'modifier-order-comparison',
          title: 'Modifier Order: Padding, Clip, Background & Touch Targets',
          caption:
            'In Compose, placing .clip() and .clickable() before .padding() ensures rounded ripples and a generous hit area.',
          ios: {
            swiftUI: {
              label: 'SwiftUI',
              filename: 'ActionChip.swift',
              code: `Text("Filter")
    .padding(.horizontal, 16)          // 1. Inner padding around text
    .padding(.vertical, 10)
    .background(Color.blue.opacity(0.15)) // 2. Fills padded bounds
    .clipShape(RoundedRectangle(cornerRadius: 12))
    .contentShape(Rectangle())         // 3. Explicit tap hit area
    .onTapGesture { onFilter() }
    .padding(8)                        // 4. Outer margin`,
            },
            uiKit: {
              label: 'UIKit',
              filename: 'ActionChipView.swift',
              code: `container.backgroundColor = .systemBlue.withAlphaComponent(0.15)
container.layer.cornerRadius = 12
container.clipsToBounds = true
container.layoutMargins = UIEdgeInsets(top: 10, left: 16, bottom: 10, right: 16)
let tap = UITapGestureRecognizer(target: self, action: #selector(onFilter))
container.addGestureRecognizer(tap)
// Outer 8pt margin defined separately in parent NSLayoutConstraints`,
            },
          },
          android: {
            compose: {
              label: 'Jetpack Compose',
              filename: 'ActionChip.kt',
              code: `Text(
    text = "Filter",
    modifier = Modifier
        .padding(8.dp)                 // 1. Outer margin (outside tap!)
        .clip(RoundedCornerShape(12.dp)) // 2. Clips background & ripple
        .background(Color(0x261A73E8)) // 3. Rounded fill
        .clickable(onClick = onFilter) // 4. Tappable + clipped ripple
        .padding(horizontal = 16.dp, vertical = 10.dp), // 5. Inner padding
)`,
            },
          },
          annotations: [
            {
              id: 'mod-order-direction',
              iosLines: [1, 8],
              androidLines: [3, 8],
              title: 'Inside-Out (SwiftUI) vs. Outside-In (Compose)',
              explanation:
                'SwiftUI modifiers wrap outward from the Text (inner padding first, outer margin last). Compose Modifier chains read top-to-bottom OUTSIDE-IN (outer margin first, inner padding last)!',
            },
            {
              id: 'mod-clip-clickable',
              iosLines: [5, 7],
              androidLines: [5, 7],
              title: 'Clip Before Clickable for Rounded Ripples',
              explanation:
                'Putting .clip() before .background() and .clickable() ensures both the fill and the Material ripple animation respect the 12.dp corner radius.',
            },
          ],
        },
      },
      {
        id: 'lists-slots-material3',
        heading: 'Lists, Slot APIs & Material 3 Theming',
        paragraphs: [
          'For scrolling feeds, `LazyColumn` and `LazyRow` are Compose’s counterparts to SwiftUI `List`/`LazyVStack` and UIKit `UICollectionView`. Unlike SwiftUI’s `ForEach` (which requires `Identifiable` or `id:`), Compose’s `items(...)` DSL lets you omit `key`—which defaults to list index position. Always pass `key = { it.id }` AND `contentType = { it.type }`: keys preserve per-row `remember` state and power smooth `Modifier.animateItem()` animations, while `contentType` lets Compose reuse composition subtrees across rows of the same layout type just like `UICollectionView` cell reuse identifiers.',
          'For component extensibility, Material 3 and idiomatic Compose rely heavily on **Slot APIs**: instead of passing 12 configuration parameters (`titleText`, `subtitleText`, `leadingIconRes`, `showTrailingChevron`), components accept named `@Composable () -> Unit` lambdas (`topBar = { ... }`, `floatingActionButton = { ... }`, `content = { innerPadding -> ... }`). This mirrors SwiftUI’s `@ViewBuilder` trailing/named closures—without needing generic type parameters on every struct!',
          'Design tokens flow down the tree via `MaterialTheme` (`colorScheme`, `typography`, `shapes`), implemented with `CompositionLocal`—the direct counterpart to SwiftUI’s `@Environment`.',
        ],
        bulletPoints: [
          {
            label: 'Scaffold innerPadding is mandatory',
            detail:
              '`Scaffold` passes `PaddingValues` representing the top bar, bottom bar, and system edge-to-edge insets. Always pass `contentPadding = innerPadding` to your `LazyColumn` so items scroll cleanly behind translucent bars without clipping.',
          },
          {
            label: 'key + contentType in LazyColumn',
            detail:
              'Keys must be Bundle-saveable (String, Long, Int). Supplying `contentType` in heterogeneous feeds dramatically cuts frame drops during fast flings.',
          },
          {
            label: 'CompositionLocal ↔ @Environment',
            detail:
              'Use `CompositionLocalProvider(LocalContentColor provides ...)` for ambient theme/context values—avoid abusing it as a hidden service locator for ViewModels.',
          },
        ],
        callout: {
          kind: 'pro-tip',
          title: 'Never Nest a LazyColumn Inside a Vertically Scrollable Column',
          body: 'Unlike SwiftUI (where nesting `List` inside `ScrollView` merely behaves weirdly), Compose immediately crashes with `IllegalStateException: Vertically scrollable component was measured with an infinity maximum height constraints`. Put headers/footers directly inside `LazyColumn` using `item(key = "header") { ... }`.',
        },
        comparison: {
          id: 'lazy-list-slot-api',
          title: 'Heterogeneous Lists & Slot APIs: SwiftUI / UIKit vs. Compose',
          caption:
            'Scaffold Slot APIs + LazyColumn item/items(key, contentType) replace NavigationStack/List and UICollectionViewDiffableDataSource.',
          ios: {
            swiftUI: {
              label: 'SwiftUI',
              filename: 'InboxView.swift',
              code: `struct InboxView: View {
    let messages: [Message]
    let onSelect: (String) -> Void

    var body: some View {
        NavigationStack {
            List {
                Section { InboxHeader() }
                ForEach(messages) { msg in // Uses Identifiable.id
                    MessageRow(msg: msg) {
                        onSelect(msg.id)
                    }
                }
            }
            .navigationTitle("Inbox")
        }
    }
}`,
            },
            uiKit: {
              label: 'UIKit',
              filename: 'InboxCollectionVC.swift',
              code: `// UICollectionView + DiffableDataSource requires:
// 1. CellRegistration<MessageCell, Message> per item type
// 2. NSDiffableDataSourceSnapshot<Section, Message.ID>
// 3. UICollectionViewCompositionalLayout configuration
var snapshot = NSDiffableDataSourceSnapshot<Section, String>()
snapshot.appendSections([.header, .messages])
snapshot.appendItems(messages.map(\\.id), toSection: .messages)
dataSource.apply(snapshot, animatingDifferences: true)`,
            },
          },
          android: {
            compose: {
              label: 'Jetpack Compose',
              filename: 'InboxScreen.kt',
              code: `@Composable
fun InboxScreen(
    messages: List<Message>,
    onSelect: (String) -> Unit,
) {
    Scaffold(
        topBar = { TopAppBar(title = { Text("Inbox") }) }, // Slot API
    ) { innerPadding ->
        LazyColumn(contentPadding = innerPadding) {
            item(key = "header", contentType = "header") {
                InboxHeader()
            }
            items(
                items = messages,
                key = { it.id },                 // Like Identifiable.id
                contentType = { "message_row" }, // Like cell reuse ID
            ) { msg ->
                MessageRow(
                    message = msg,
                    onClick = { onSelect(msg.id) },
                    modifier = Modifier.animateItem(),
                )
            }
        }
    }
}`,
            },
          },
          annotations: [
            {
              id: 'list-slot-api',
              iosLines: [6, 16],
              androidLines: [6, 9],
              title: 'Scaffold Slot API & Edge-to-Edge innerPadding',
              explanation:
                'Scaffold accepts @Composable lambdas for slots like topBar and passes innerPadding to content. Feeding innerPadding into LazyColumn’s contentPadding lets rows scroll cleanly under bars without clipping.',
            },
            {
              id: 'list-keys',
              iosLines: [8, 13],
              androidLines: [10, 23],
              title: 'item / items with key, contentType & animateItem()',
              explanation:
                'Headers live inside LazyColumn via item { }. Always set key (for stable state & animateItem()) and contentType (for efficient subtree reuse across mixed item types).',
            },
          ],
        },
      },
    ],
    checkIn: [
      {
        id: 'm3-q1-modifier-order',
        prompt:
          'Compare these two Compose modifiers on a `Text("Save")` button. Which statement is accurate?',
        codeSnippet: {
          language: 'kotlin',
          code: `// A
Modifier.clickable(onClick = onSave).padding(16.dp)

// B
Modifier.padding(16.dp).clickable(onClick = onSave)`,
        },
        options: [
          'Both produce identical touch targets because Compose merges all padding before applying clickable.',
          'A makes the entire outer padded region tappable with a full ripple; B shrinks the touch target and ripple inside the 16.dp margin.',
          'B makes the entire outer padded region tappable; A shrinks the touch target inside the padding.',
          'A fails to compile because clickable must always be the final modifier in the chain.',
        ],
        correctIndex: 1,
        explanation:
          'Compose Modifier chains execute strictly outside-in. In A, clickable wraps the padding, so taps anywhere in the 16.dp padding trigger onSave and show the ripple across the full area. In B, the 16.dp acts as outer margin outside the clickable region.',
      },
      {
        id: 'm3-q2-nested-scroll',
        prompt:
          'You wrap a `Header()` and a `LazyColumn` inside a `Column(Modifier.verticalScroll(rememberScrollState()))` so the whole screen scrolls together. What happens at runtime?',
        options: [
          'It works smoothly, and Compose merges the two scroll containers automatically.',
          'The LazyColumn renders all items eagerly with no recycling, causing jank.',
          'Compose throws an IllegalStateException because a vertically scrollable LazyColumn cannot be measured with infinite height constraints.',
          'Only the Header scrolls while the LazyColumn stays pinned.',
        ],
        correctIndex: 2,
        explanation:
          'A scrollable Column passes Constraints.Infinity as maxHeight to its children, which breaks LazyColumn’s viewport calculation and throws an IllegalStateException immediately. Fix it by removing the outer scrollable Column and placing the header inside `LazyColumn { item { Header() }; items(...) }` instead.',
      },
      {
        id: 'm3-q3-lazy-keys',
        prompt:
          'Each row in a `LazyColumn` holds local `var expanded by remember { mutableStateOf(false) }`. You omit `key = { it.id }` and prepend a brand-new item at index 0 while row 0 was expanded. What happens?',
        options: [
          'The previously expanded item moves to index 1 and stays expanded.',
          'The newly inserted item at index 0 inherits `expanded = true`, while the original item at index 1 collapses.',
          'Compose throws a MissingKeyException in debug builds.',
          'All rows reset `expanded` to false whenever the list size changes.',
        ],
        correctIndex: 1,
        explanation:
          'Without an explicit `key`, LazyColumn keys each row by its list index (0, 1, 2...). Prepending a new item puts it at index 0, so it inherits the Slot Table’s remembered state from old index 0! Always provide a stable unique `key = { it.id }`.',
      },
      {
        id: 'm3-q4-composable-color',
        prompt:
          'Why does calling a `@Composable` function like `ConfirmDialog()` directly inside `Button(onClick = { ConfirmDialog() })` fail to compile?',
        options: [
          'Dialogs can only be shown from an Activity, not from inside a Button.',
          '`@Composable` functions require a compiler-injected `Composer` context, which a plain `() -> Unit` onClick lambda does not have.',
          'Button’s onClick runs on a background thread where UI calls are forbidden.',
          'ConfirmDialog() must return `some View` to be displayed.',
        ],
        correctIndex: 1,
        explanation:
          '`@Composable` is a compiler-enforced function color (like `suspend`). The `onClick` lambda is a standard event callback, not a composition scope. Instead, flip state inside `onClick = { showDialog = true }` and conditionally emit `if (showDialog) ConfirmDialog()` in the Composable body.',
      },
    ],
  },

  // =========================================================================
  // MODULE 4: STATE MANAGEMENT & RECOMPOSITION
  // =========================================================================
  {
    id: 'state-recomposition',
    number: 4,
    title: 'State Management & Recomposition',
    shortTitle: 'State & Recomposition',
    subtitle:
      'State hoisting & UDF, ViewModel + StateFlow vs. @Observable, Snapshot recomposition, stability, and Side Effects.',
    track: 'compose-core',
    estimatedMinutes: 25,
    iosAnalogueSummary:
      '@State, @Binding, @Observable, SwiftUI diffing & .task → remember/mutableStateOf, State Hoisting, ViewModel + StateFlow, Snapshot skipping & LaunchedEffect',
    keyTakeaways: [
      'Compose intentionally has no SwiftUI `$binding` two-way syntax: hoist state via Unidirectional Data Flow (pass immutable `value` down, `onValueChange` callbacks up).',
      'Use `remember { derivedStateOf { ... } }` when computing a low-frequency boolean/label from high-frequency state like scroll offset so you don’t recompose every pixel.',
      'Expose a single immutable `StateFlow<UiState>` from `ViewModel`, update it atomically via `_uiState.update { it.copy(...) }`, and collect with `collectAsStateWithLifecycle()`.',
      'Kotlin 2.0+ Strong Skipping Mode skips recomposition even for unstable types via instance equality (===) and auto-remembers lambdas, while @Immutable / ImmutableList enable structural skipping.',
      'Defer animated state reads to Layout/Draw phases using lambda modifiers (`Modifier.graphicsLayer { }`, `Modifier.offset { }`), and contain imperative side effects in `LaunchedEffect` / `DisposableEffect` / `rememberUpdatedState`.',
    ],
    sections: [
      {
        id: 'local-state-hoisting-udf',
        heading: 'Local State, State Hoisting & Unidirectional Data Flow',
        paragraphs: [
          'In SwiftUI, `@State` holds local view state and `$query` (`Binding<String>`) passes a two-way read/write handle down to child views. Jetpack Compose deliberately rejects two-way bindings in favor of strict **Unidirectional Data Flow (UDF)** via **State Hoisting**: a parent owns the state and passes two parameters to its child—the current immutable value (`query: String`) and an event callback (`onQueryChange: (String) -> Unit`). State flows down; events flow up.',
          'This pattern pays huge dividends in large codebases: child Composables become pure, stateless functions that are trivial to `@Preview` in Android Studio, test in isolation, and reuse across different state owners (local `rememberSaveable` today, `ViewModel` tomorrow).',
          'Watch out for computed properties on high-frequency state! In SwiftUI `@Observable`, reading a computed property only invalidates when tracked dependencies change, and scroll geometry is handled outside `body`. In Compose, reading `listState.firstVisibleItemIndex > 0` directly inside a Composable subscribes that entire scope to every single scroll tick. Wrapping it in `remember { derivedStateOf { listState.firstVisibleItemIndex > 0 } }` buffers those reads so your Composable only recomposes when the boolean actually flips from `false` to `true`!',
        ],
        bulletPoints: [
          {
            label: 'No `$binding` by design',
            detail:
              'Replace SwiftUI `@Binding var text: String` with `(text: String, onTextChange: (String) -> Unit)`. The parent stays the single source of truth and can validate, debounce, or intercept edits.',
          },
          {
            label: 'Stateful vs. Stateless split',
            detail:
              'Production Android screens often pair a thin stateful route (`SearchRoute(viewModel)`) with a pure stateless screen (`SearchScreen(uiState, onQueryChange)`) for instant previews and hermetic UI tests.',
          },
          {
            label: 'derivedStateOf for scroll & fast-changing inputs',
            detail:
              'Use `derivedStateOf` when inputs change more often than the output (e.g., scroll position → `showScrollToTopFab`). Do NOT use `derivedStateOf` for cheap 1:1 transforms like `firstName + lastName`—that adds unnecessary Snapshot overhead.',
          },
        ],
        callout: {
          kind: 'mental-model',
          title: 'State Flows Down, Events Flow Up',
          body: 'Whenever your SwiftUI instincts reach for `@Binding`, translate it mentally into `(value: T, onValueChange: (T) -> Unit)`. Keeping leaf Composables stateless eliminates bidirectional mutation bugs and makes `@Preview` effortless.',
        },
        comparison: {
          id: 'state-hoisting-vs-binding',
          title: 'State Hoisting & derivedStateOf vs. SwiftUI @Binding',
          caption:
            'Compose replaces two-way $query bindings with explicit (query, onQueryChange) hoisting and derivedStateOf for scroll-derived flags.',
          ios: {
            swiftUI: {
              label: 'SwiftUI',
              filename: 'SearchableList.swift',
              code: `struct SearchableList: View {
    @State private var query = ""

    var body: some View {
        VStack {
            SearchField(query: $query) // Two-way Binding<String>
            ResultsList(query: query)
        }
    }
}

struct SearchField: View {
    @Binding var query: String

    var body: some View {
        TextField("Search…", text: $query)
    }
}`,
            },
            uiKit: {
              label: 'UIKit',
              filename: 'SearchFieldView.swift',
              code: `final class SearchFieldView: UIView, UITextFieldDelegate {
    var onQueryChange: ((String) -> Void)?
    private let textField = UITextField()

    func render(query: String) {
        if textField.text != query { textField.text = query }
    }

    @objc private func editingChanged() {
        onQueryChange?(textField.text ?? "")
    }
}`,
            },
          },
          android: {
            compose: {
              label: 'Jetpack Compose',
              filename: 'SearchableList.kt',
              code: `@Composable
fun SearchableList(listState: LazyListState = rememberLazyListState()) {
    var query by rememberSaveable { mutableStateOf("") }
    // Recomposes ONLY when the boolean flips, not on every scroll pixel!
    val showTopButton by remember {
        derivedStateOf { listState.firstVisibleItemIndex > 0 }
    }

    Column {
        SearchField(query = query, onQueryChange = { query = it })
        ResultsList(query = query, listState = listState)
        if (showTopButton) { ScrollToTopFab() }
    }
}

@Composable
fun SearchField(query: String, onQueryChange: (String) -> Unit) {
    OutlinedTextField(value = query, onValueChange = onQueryChange)
}`,
            },
          },
          annotations: [
            {
              id: 'hoist-udf',
              iosLines: [6, 17],
              androidLines: [10, 18],
              title: 'Explicit (value, onValueChange) vs. @Binding',
              explanation:
                'SearchField holds zero mutable state of its own. The parent passes the current String down and handles updates via the onQueryChange lambda.',
            },
            {
              id: 'hoist-derived',
              iosLines: [2, 2],
              androidLines: [4, 7],
              title: 'derivedStateOf Prevents Per-Pixel Recomposition',
              explanation:
                'Reading listState.firstVisibleItemIndex inside derivedStateOf ensures SearchableList only recomposes when the boolean changes between true and false.',
            },
          ],
        },
      },
      {
        id: 'screen-state-viewmodel-stateflow',
        heading: 'Screen State: ViewModel + StateFlow vs. @Observable',
        paragraphs: [
          'For screen-level state, modern iOS uses Swift 5.9+ `@Observable` classes (or legacy `ObservableObject` + `@Published`), where SwiftUI tracks per-property access automatically. Modern Android’s standard architecture pairs a Jetpack `ViewModel` with a single immutable `StateFlow<UiState>` (backed by a private `MutableStateFlow`).',
          'At first glance, iOS engineers often worry: "If my entire screen’s state is one `UiState` data class in a `StateFlow`, won’t changing one boolean recompose the whole screen?" No! When `uiState` emits a new snapshot, Compose’s top-level screen re-runs cheaply and passes narrowed fields (`uiState.header`, `uiState.items`) to child Composables. Compose compares each child’s inputs against the previous composition in the Slot Table and **skips** every child whose inputs didn’t change.',
          'Always mutate `MutableStateFlow` using `_uiState.update { current -> current.copy(...) }` instead of `_uiState.value = _uiState.value.copy(...)`. Because multiple coroutines may concurrently emit updates, direct `.value` read-modify-write suffers from lost-update race conditions, whereas `.update { ... }` executes an atomic compare-and-swap (CAS) loop.',
        ],
        bulletPoints: [
          {
            label: 'Private MutableStateFlow + public StateFlow',
            detail:
              'Expose `val uiState: StateFlow<UiState> = _uiState.asStateFlow()` so UI code can never mutate ViewModel state directly.',
          },
          {
            label: 'Atomic `_uiState.update { ... }`',
            detail:
              'Always prefer `.update { it.copy(...) }` over `_uiState.value = ...` to prevent concurrent coroutine clobbering.',
          },
          {
            label: 'collectAsStateWithLifecycle()',
            detail:
              'Bridges `StateFlow<T>` into Compose `State<T>` while automatically pausing upstream collection when the Activity moves to `STOPPED` (background).',
          },
        ],
        callout: {
          kind: 'gotcha',
          title: 'Never Write `_uiState.value = _uiState.value.copy(...)`',
          body: 'If two coroutines run concurrently—say one updates `isRefreshing` while another updates `badgeCount`—reading `.value`, copying, and assigning back can silently overwrite the other coroutine’s change. `_uiState.update { it.copy(...) }` is lock-free and atomic.',
        },
        comparison: {
          id: 'viewmodel-stateflow-vs-observable',
          title: 'Screen State Holder: @Observable / Combine vs. ViewModel + StateFlow',
          caption:
            'Immutable UiState snapshots updated via atomic .update {} and collected lifecycle-safely in Compose.',
          ios: {
            swiftUI: {
              label: 'SwiftUI (@Observable)',
              filename: 'ProfileViewModel.swift',
              code: `@Observable @MainActor
final class ProfileViewModel {
    private(set) var name = ""
    private(set) var isFollowing = false
    private(set) var isSaving = false

    func toggleFollow() async {
        isSaving = true
        defer { isSaving = false }
        isFollowing = (try? await repo.setFollowing(!isFollowing)) ?? isFollowing
    }
}

struct ProfileView: View {
    @State private var vm = ProfileViewModel()
    var body: some View {
        Button(vm.isFollowing ? "Following" : "Follow") {
            Task { await vm.toggleFollow() }
        }
    }
}`,
            },
            uiKit: {
              label: 'UIKit (Combine)',
              filename: 'ProfileCombineVM.swift',
              code: `final class ProfileCombineVM {
    @Published private(set) var isFollowing = false
    private var cancellables = Set<AnyCancellable>()
}

// In UIViewController:
viewModel.$isFollowing
    .receive(on: DispatchQueue.main)
    .sink { [weak self] following in
        self?.followButton.setTitle(following ? "Following" : "Follow", for: .normal)
    }
    .store(in: &cancellables)`,
            },
          },
          android: {
            compose: {
              label: 'Compose + ViewModel',
              filename: 'ProfileViewModel.kt',
              code: `data class ProfileUiState(
    val name: String = "",
    val isFollowing: Boolean = false,
    val isSaving: Boolean = false,
)

@HiltViewModel
class ProfileViewModel @Inject constructor(
    private val repo: ProfileRepository,
) : ViewModel() {
    private val _uiState = MutableStateFlow(ProfileUiState())
    val uiState: StateFlow<ProfileUiState> = _uiState.asStateFlow()

    fun toggleFollow() = viewModelScope.launch {
        val next = !_uiState.value.isFollowing
        _uiState.update { it.copy(isSaving = true) }
        val saved = try { repo.setFollowing(next) } catch (_: IOException) { null }
        _uiState.update { it.copy(isFollowing = saved ?: it.isFollowing, isSaving = false) }
    }
}

@Composable
fun ProfileRoute(viewModel: ProfileViewModel = hiltViewModel()) {
    val state by viewModel.uiState.collectAsStateWithLifecycle()
    Button(onClick = viewModel::toggleFollow, enabled = !state.isSaving) {
        Text(if (state.isFollowing) "Following" else "Follow")
    }
}`,
            },
          },
          annotations: [
            {
              id: 'vm-state-contract',
              iosLines: [1, 5],
              androidLines: [1, 12],
              title: 'Single Immutable UiState vs. Mutable @Observable Properties',
              explanation:
                'Android ViewModels consolidate screen properties into one immutable data class exposed as a read-only StateFlow, preventing impossible intermediate states.',
            },
            {
              id: 'vm-atomic-update',
              iosLines: [7, 11],
              androidLines: [14, 19],
              title: 'Atomic .update {} & viewModelScope',
              explanation:
                'viewModelScope ties async work to the ViewModel (surviving rotation, canceling on clear). _uiState.update performs an atomic CAS update.',
            },
            {
              id: 'vm-collect',
              iosLines: [15, 20],
              androidLines: [23, 27],
              title: 'collectAsStateWithLifecycle()',
              explanation:
                'Converts StateFlow into Compose State while automatically stopping collection when the Activity goes into the background.',
            },
          ],
        },
      },
      {
        id: 'recomposition-stability-effects',
        heading: 'Recomposition, Stability, Strong Skipping & Side Effects',
        paragraphs: [
          'Compose renders UI across three distinct phases: **Composition** (what UI to show) → **Layout** (where to place it) → **Drawing** (rendering pixels). When a Compose `State<T>` value changes, the **Snapshot System** invalidates *only* the restartable `@Composable` scopes that actually read that state. Crucially, recompositions can execute in any order, run concurrently, be skipped entirely, or be canceled mid-frame—so composition functions MUST remain pure and side-effect free.',
          'Historically, Compose performance debugging revolved around **Stability**. If a Composable took a parameter the compiler couldn’t prove immutable—most notoriously `kotlin.collections.List<T>` (because `MutableList` implements `List`!) or a class from a pure-Kotlin Gradle module without the Compose compiler—that parameter was marked *Unstable*, forcing the Composable to recompose on every parent pass even when nothing changed. In Kotlin 2.0.20+, **Strong Skipping Mode** is enabled by default: the compiler now skips Composables with unstable parameters using pointer equality (`===`) and automatically wraps unstable-capturing lambdas in `remember`. Even with Strong Skipping, annotating UI models with `@Immutable` / `@Stable` or using `kotlinx.collections.immutable` (`ImmutableList`) remains best practice so Compose can skip via structural `equals()` even when a new list instance is created.',
          'Whenever you need imperative work tied to composition (network triggers, analytics, registering listeners), use Compose’s Side Effect APIs: `LaunchedEffect(key)` ↔ SwiftUI `.task(id: key)`, `DisposableEffect(key)` for paired setup/teardown, and `rememberUpdatedState(callback)` to safely read the latest lambda inside a long-lived `LaunchedEffect(Unit)` without restarting the coroutine. Explore how stability, skipping, and `derivedStateOf` behave in the interactive Recomposition Visualizer below!',
        ],
        bulletPoints: [
          {
            label: 'Strong Skipping Mode (Kotlin 2.0.20+ default)',
            detail:
              'Unstable parameters are compared by reference (`===`) instead of blocking skipping completely, and lambdas are auto-remembered. Use `ImmutableList` / `@Immutable` when you also want structural (`==`) skipping.',
          },
          {
            label: 'LaunchedEffect(key) ↔ SwiftUI .task(id:)',
            detail:
              'Launches a coroutine scoped to the Composition; automatically cancels and relaunches whenever `key` changes, and cancels cleanly when leaving the tree.',
          },
          {
            label: 'rememberUpdatedState(value)',
            detail:
              'Prevents stale-closure bugs inside `LaunchedEffect(Unit)` (e.g., splash-screen timeout calling an `onTimeout` callback that changed during recomposition).',
          },
          {
            label: 'Phase Deferral for 120fps Animations',
            detail:
              'Passing a `() -> Float` lambda to `Modifier.graphicsLayer { alpha = progress() }` or `Modifier.offset { ... }` reads state during Draw/Layout, skipping Composition completely!',
          },
        ],
        callout: {
          kind: 'pro-tip',
          title: 'Defer Animated State Reads to Layout/Draw Phase',
          body: 'Reading an animated `State<Float>` directly in a Composable (`Modifier.alpha(animatedAlpha)`) forces Recomposition on every single frame. Switching to `Modifier.graphicsLayer { alpha = animatedAlpha }` defers the read to the Draw phase—zero recompositions at 120fps!',
        },
        playgroundId: 'recomposition',
        comparison: {
          id: 'side-effects-stability',
          title: 'Side Effects, Stale Callbacks & Phase Deferral',
          caption:
            'Use @Immutable models, LaunchedEffect + rememberUpdatedState for safe async work, and lambda modifiers to bypass recomposition.',
          ios: {
            swiftUI: {
              label: 'SwiftUI',
              filename: 'SplashBanner.swift',
              code: `struct SplashBanner: View {
    let bannerId: String
    let alpha: CGFloat
    let onTimeout: () -> Void

    var body: some View {
        BannerCard(id: bannerId)
            .opacity(alpha)
            .task(id: bannerId) {
                try? await Task.sleep(for: .seconds(3))
                guard !Task.isCancelled else { return }
                onTimeout()
            }
    }
}`,
            },
            uiKit: {
              label: 'UIKit',
              filename: 'SplashBannerVC.swift',
              code: `final class SplashBannerVC: UIViewController {
    private var timerTask: Task<Void, Never>?
    var onTimeout: (() -> Void)?

    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        timerTask = Task {
            try? await Task.sleep(for: .seconds(3))
            guard !Task.isCancelled else { return }
            self.onTimeout?()
        }
    }

    override func viewWillDisappear(_ animated: Bool) {
        super.viewWillDisappear(animated)
        timerTask?.cancel()
    }
}`,
            },
          },
          android: {
            compose: {
              label: 'Jetpack Compose',
              filename: 'SplashBanner.kt',
              code: `@Immutable
data class BannerUiModel(val id: String, val title: String)

@Composable
fun SplashBanner(
    model: BannerUiModel,
    alphaProvider: () -> Float, // Deferred state read!
    onTimeout: () -> Unit,
) {
    // Always holds latest onTimeout without restarting LaunchedEffect
    val latestOnTimeout by rememberUpdatedState(onTimeout)

    LaunchedEffect(model.id) {
        delay(3_000)
        latestOnTimeout()
    }

    BannerCard(
        model = model,
        // Read inside Draw phase -> 0 recompositions during animation!
        modifier = Modifier.graphicsLayer { alpha = alphaProvider() },
    )
}`,
            },
          },
          annotations: [
            {
              id: 'fx-immutable',
              iosLines: [1, 4],
              androidLines: [1, 2],
              title: '@Immutable Contract for Structural Skipping',
              explanation:
                'Marking BannerUiModel @Immutable tells the Compose compiler its fields will never mutate, enabling structural equality skipping even across Gradle module boundaries.',
            },
            {
              id: 'fx-updated-state',
              iosLines: [9, 13],
              androidLines: [10, 16],
              title: 'LaunchedEffect + rememberUpdatedState',
              explanation:
                'LaunchedEffect(model.id) restarts only when model.id changes (like SwiftUI .task(id:)). Wrapping onTimeout in rememberUpdatedState ensures the latest callback fires after the 3s delay without resetting the timer.',
            },
            {
              id: 'fx-graphics-layer',
              iosLines: [8, 8],
              androidLines: [20, 21],
              title: 'Draw-Phase Lambda Modifier',
              explanation:
                'Passing alphaProvider: () -> Float and invoking it inside Modifier.graphicsLayer { } keeps the State read out of Composition entirely.',
            },
          ],
        },
      },
    ],
    checkIn: [
      {
        id: 'm4-q1-derived-state',
        prompt:
          'You render a "Back to top" FAB whenever `listState.firstVisibleItemIndex > 0`. Why should you wrap this check in `remember { derivedStateOf { ... } }`?',
        options: [
          'Reading listState inside a Composable without derivedStateOf throws a ConcurrentModificationException.',
          'Without derivedStateOf, the Composable recomposes on every scroll tick; derivedStateOf only triggers recomposition when the boolean result actually flips.',
          'derivedStateOf automatically persists scroll position across process death.',
          'derivedStateOf moves the calculation off the main thread onto Dispatchers.Default.',
        ],
        correctIndex: 1,
        explanation:
          'listState.firstVisibleItemIndex changes frequently while scrolling. derivedStateOf creates a buffered Snapshot state that only notifies readers when its computed output (false ↔ true) changes.',
      },
      {
        id: 'm4-q2-remember-updated-state',
        prompt:
          'Consider a `LaunchedEffect(Unit)` that calls `delay(3_000)` and then invokes an `onTimeout` lambda parameter directly (WITHOUT `rememberUpdatedState`). At t=1s, the parent recomposes and passes a NEW `onTimeout` lambda. What executes at t=3s?',
        options: [
          'The new `onTimeout` lambda, because Compose automatically updates captured parameters.',
          'The LaunchedEffect cancels at t=1s and restarts a fresh 3-second delay with the new lambda.',
          'The OLD stale `onTimeout` lambda captured at t=0s, because `LaunchedEffect(Unit)` did not restart.',
          'Neither—Compose throws an IllegalStateException for stale lambda capture.',
        ],
        correctIndex: 2,
        explanation:
          'Because the key is `Unit` (constant), `LaunchedEffect` never restarts on recomposition, so its coroutine closure still holds the original `onTimeout` from t=0s. Wrap `onTimeout` in `val currentOnTimeout by rememberUpdatedState(onTimeout)` to always invoke the latest lambda without restarting the timer.',
      },
      {
        id: 'm4-q3-list-stability',
        prompt:
          'Why did passing a standard `kotlin.collections.List<Article>` to a `@Composable` historically disable smart skipping, and how does modern Compose (Kotlin 2.0.20+) handle it?',
        options: [
          'List is a final class that cannot be compared; Kotlin 2.0 removed List support from Compose.',
          'Because MutableList implements List, the compiler treats List as unstable; Strong Skipping Mode now skips via instance equality (===), while ImmutableList enables structural (==) skipping.',
          'List is only unstable if it contains more than 100 items.',
          'Standard List is always deeply immutable in Kotlin, so it never affected skipping.',
        ],
        correctIndex: 1,
        explanation:
          'Because a MutableList can be passed as a List<T> and mutated silently, the Compose compiler treats standard List as unstable. Strong Skipping Mode (default in Kotlin 2.0.20+) mitigates this by skipping unstable params if the object reference (===) is identical, while `kotlinx.collections.immutable.ImmutableList` gives full structural (==) skipping.',
      },
      {
        id: 'm4-q4-phase-deferral',
        prompt:
          'During a 120fps scroll-driven fade animation, why is `Modifier.graphicsLayer { alpha = animatedAlpha.value }` dramatically faster than `Modifier.alpha(animatedAlpha.value)`?',
        options: [
          'graphicsLayer runs on Dispatchers.IO instead of the main thread.',
          'Modifier.alpha() forces Recomposition on every frame, whereas graphicsLayer defers reading animatedAlpha.value to the Draw phase, skipping Composition and Layout.',
          'Modifier.alpha() is deprecated and uses legacy Android Views under the hood.',
          'graphicsLayer disables hardware acceleration so frames render synchronously.',
        ],
        correctIndex: 1,
        explanation:
          'Reading `animatedAlpha.value` inside the Composable parameter list subscribes the entire Composable scope to every frame tick. Deferring the read into `Modifier.graphicsLayer { }` moves the Snapshot read into the Draw phase—zero recompositions and zero re-layouts!',
      },
    ],
  },

  // =========================================================================
  // MODULE 5: CONCURRENCY: COROUTINES & FLOW
  // =========================================================================
  {
    id: 'coroutines-flow',
    number: 5,
    title: 'Concurrency: Coroutines & Flow',
    shortTitle: 'Coroutines & Flow',
    subtitle:
      'suspend & Dispatchers, Job vs. SupervisorJob structured concurrency, Cold Flow vs. Hot StateFlow, and cancellation pitfalls.',
    track: 'platform-architecture',
    estimatedMinutes: 24,
    iosAnalogueSummary:
      'Swift async/await, @MainActor, TaskGroup, AsyncSequence & Combine → suspend, Dispatchers, coroutineScope/supervisorScope, Flow & StateFlow',
    keyTakeaways: [
      'Make suspend functions main-safe by switching internally via `withContext(Dispatchers.IO)` (blocking I/O) or `Dispatchers.Default` (CPU)—unlike Swift’s cooperative pool, Dispatchers.IO is built for blocking calls.',
      '`coroutineScope` cancels all siblings if one child throws (like Swift `withThrowingTaskGroup`); `supervisorScope` / `SupervisorJob` isolates child failures.',
      'Cold `Flow` ↔ `AsyncSequence`; Hot `StateFlow` ↔ Combine `CurrentValueSubject` (conflates & deduplicates!); Hot `SharedFlow` ↔ `PassthroughSubject`.',
      'Use `stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), initial)` so upstream flows survive 100ms screen rotations without restarting, yet shut down 5s after backgrounding.',
      'NEVER swallow `CancellationException` in `catch (e: Exception)` or `runCatching`—it breaks structured concurrency! Always rethrow `CancellationException` and collect UI flows with `collectAsStateWithLifecycle()`.',
    ],
    sections: [
      {
        id: 'suspend-dispatchers-structured',
        heading: 'suspend Functions, Dispatchers & Structured Concurrency',
        paragraphs: [
          'Kotlin `suspend fun` maps directly to Swift `async func`: the compiler transforms both into continuation-based state machines that suspend without blocking OS threads. The biggest difference is thread scheduling. Swift hides thread pools behind `@MainActor`, custom actors, and a fixed-width cooperative thread pool that you must *never* block. Kotlin Coroutines make thread pools explicit via **Dispatchers**: `Dispatchers.Main` (UI thread, ↔ `@MainActor`), `Dispatchers.Default` (CPU-bound pool sized to CPU cores), and `Dispatchers.IO` (an elastic pool of 64+ threads specifically designed for blocking disk/Room/OkHttp I/O).',
          'Google’s Android coroutines convention is **main-safety**: callers should always be able to invoke a repository’s `suspend` function from `Dispatchers.Main` (inside `viewModelScope.launch { ... }`) without worrying about threading. The repository itself switches to `withContext(Dispatchers.IO)` or `Dispatchers.Default` right around the blocking/heavy work.',
          'For structured concurrency, compare `coroutineScope` vs. `supervisorScope`. Inside `coroutineScope { val a = async { ... }; val b = async { ... } }`, if `a` throws an exception, `b` is immediately canceled and the exception propagates—mirroring Swift’s `withThrowingTaskGroup` or `async let`. Inside `supervisorScope` (or `viewModelScope`, which uses `SupervisorJob()` under the hood!), one failing child coroutine does NOT cancel its siblings—essential so one failing analytics ping doesn’t kill your user’s checkout request! Experiment with parent/child cancellation and failure propagation in the interactive Coroutines Tree below.',
        ],
        bulletPoints: [
          {
            label: 'Dispatchers.Main / IO / Default',
            detail:
              'Main = UI Looper (`@MainActor`). IO = blocking network/file/DB calls. Default = heavy JSON parsing, sorting, DiffUtil. Always inject Dispatchers via DI so unit tests can substitute `TestDispatcher`.',
          },
          {
            label: 'launch vs. async',
            detail:
              '`launch` is fire-and-forget (returns `Job`; uncaught exceptions propagate to parent/handler). `async` computes a result (returns `Deferred<T>`, retrieved via `.await()`, like Swift `async let`).',
          },
          {
            label: 'coroutineScope vs. supervisorScope',
            detail:
              'Use `coroutineScope` when all subtasks must succeed together (atomic screen load). Use `supervisorScope` when sibling widgets/requests should succeed or fail independently.',
          },
          {
            label: 'Avoid GlobalScope',
            detail:
              'Just like untracked `Task.detached` in Swift, `GlobalScope` breaks structured concurrency, leaks work past screen exit, and makes tests flaky.',
          },
        ],
        callout: {
          kind: 'gotcha',
          title: 'viewModelScope Uses SupervisorJob, But coroutineScope Does Not',
          body: 'Launching two sibling `viewModelScope.launch` blocks isolates them—one failing won’t kill the other. Inside a single `coroutineScope { async {}; async {} }`, however, one failure cancels the whole group. Don’t wrap a `try/catch` around `.await()` expecting to stop sibling cancellation unless you are inside a `supervisorScope`!',
        },
        playgroundId: 'coroutines',
        comparison: {
          id: 'structured-concurrency-comparison',
          title: 'Structured Parallelism: Swift async let / TaskGroup vs. Kotlin Coroutines',
          caption:
            'Make repository suspend functions main-safe with withContext(Dispatchers.IO), and fan out parallel work inside coroutineScope.',
          ios: {
            swiftUI: {
              label: 'Swift 6 (async/await)',
              filename: 'DashboardLoader.swift',
              code: `@MainActor
final class DashboardViewModel {
    func loadDashboard(userId: String) async throws -> Dashboard {
        // Structured concurrency: if either fails, sibling is cancelled
        async let profile = profileRepo.fetch(userId)
        async let feed = feedRepo.fetchLatest(userId)
        return try await Dashboard(profile: profile, feed: feed)
    }
}

// Repository stays off MainActor (nonisolated async)
func fetch(_ id: String) async throws -> Profile {
    try await api.getProfile(id)
}`,
            },
            uiKit: {
              label: 'UIKit (Manual Task)',
              filename: 'DashboardVC.swift',
              code: `final class DashboardVC: UIViewController {
    private var loadTask: Task<Void, Never>?

    override func viewDidLoad() {
        super.viewDidLoad()
        loadTask = Task {
            let dashboard = try? await viewModel.loadDashboard(userId: id)
            guard !Task.isCancelled else { return }
            render(dashboard)
        }
    }

    deinit { loadTask?.cancel() }
}`,
            },
          },
          android: {
            compose: {
              label: 'Kotlin Coroutines',
              filename: 'DashboardViewModel.kt',
              code: `class DashboardViewModel(
    private val profileRepo: ProfileRepository,
    private val feedRepo: FeedRepository,
) : ViewModel() {
    fun loadDashboard(userId: String) = viewModelScope.launch {
        // coroutineScope: if either async throws, sibling is cancelled!
        val dashboard = coroutineScope {
            val profile = async { profileRepo.fetch(userId) }
            val feed = async { feedRepo.fetchLatest(userId) }
            Dashboard(profile = profile.await(), feed = feed.await())
        }
        _uiState.update { DashboardUiState.Ready(dashboard) }
    }
}

// Main-safe repository function switches to IO dispatcher internally
suspend fun fetch(id: String): Profile = withContext(Dispatchers.IO) {
    api.getProfileBlocking(id)
}`,
            },
          },
          annotations: [
            {
              id: 'coro-scope-parallel',
              iosLines: [4, 7],
              androidLines: [6, 11],
              title: 'coroutineScope + async/await vs. async let',
              explanation:
                'Both establish structured child tasks that run concurrently and automatically cancel siblings if one child throws an error.',
            },
            {
              id: 'coro-main-safe',
              iosLines: [11, 14],
              androidLines: [16, 19],
              title: 'Main-Safety via withContext(Dispatchers.IO)',
              explanation:
                'Because viewModelScope defaults to Dispatchers.Main.immediate, repositories wrap blocking disk/network calls in withContext(Dispatchers.IO) so callers stay clean.',
            },
          ],
        },
      },
      {
        id: 'flow-stateflow-sharedflow',
        heading: 'Reactive Streams: Flow, StateFlow & SharedFlow',
        paragraphs: [
          'Kotlin Flow unifies what iOS splits across Swift `AsyncSequence` and Apple’s `Combine` framework—built natively on top of Coroutines with built-in backpressure and structured cancellation.',
          'Map the three core types cleanly: a **cold `Flow<T>`** is like `AsyncSequence`—its producer block does nothing until someone collects it, and each collector gets its own independent stream. A **hot `StateFlow<T>`** is like Combine’s `CurrentValueSubject`—it always holds a latest `.value`, replays that value immediately to new collectors, and **conflates & deduplicates** consecutive equal values via `equals()`. A **hot `SharedFlow<T>`** is like Combine’s `PassthroughSubject`—configurable `replay` and buffer overflow policy, without equality deduplication.',
          'Every production Android codebase uses one golden idiom to convert cold repository Flows (like a Room database query or search pipeline) into UI-ready `StateFlow`: `.stateIn(scope = viewModelScope, started = SharingStarted.WhileSubscribed(stopTimeoutMillis = 5_000), initialValue = ...)`. Why `5_000` milliseconds? When the user rotates their phone, the old Activity unsubscribes and the recreated Activity resubscribes ~100ms later. The 5-second grace period keeps the upstream DB/WebSocket active across rotations, while still shutting it down 5 seconds after the user backgrounds the app to save battery!',
        ],
        bulletPoints: [
          {
            label: 'Cold Flow ↔ AsyncSequence',
            detail:
              'Lazy per-collector stream with rich operators (`map`, `filter`, `debounce`, `distinctUntilChanged`, `flatMapLatest`, `combine`).',
          },
          {
            label: 'Hot StateFlow ↔ CurrentValueSubject',
            detail:
              'Always has an initial value and skips duplicate consecutive emissions (`old == new`). That’s why mutating a MutableList inside UiState never triggers a StateFlow emission!',
          },
          {
            label: 'Hot SharedFlow ↔ PassthroughSubject (Use Sparingly for UI Events!)',
            detail:
              'Google’s modern Android guidance prefers modeling one-off UI events (snackbars, navigation) as fields in `UiState` (e.g., `snackbarMessage: String?` cleared via `onSnackbarShown()`) instead of `SharedFlow`, because `SharedFlow(replay = 0)` drops events emitted while the UI is stopped during a config change.',
          },
          {
            label: 'WhileSubscribed(5_000) grace window',
            detail:
              'Avoids restarting expensive upstream queries during rapid screen rotations while preventing background battery drain.',
          },
        ],
        callout: {
          kind: 'pro-tip',
          title: 'Why SharingStarted.WhileSubscribed(5_000) Is Everywhere',
          body: 'Using `SharingStarted.Eagerly` wastes battery collecting flows while the app is backgrounded. Using `WhileSubscribed(0)` tears down and restarts upstream DB/network streams on every screen rotation. `WhileSubscribed(5_000)` hits the sweet spot between both.',
        },
        comparison: {
          id: 'flow-vs-combine-asyncsequence',
          title: 'Reactive Search Pipeline: Combine vs. Kotlin Flow + stateIn',
          caption:
            'flatMapLatest automatically cancels the previous in-flight search Flow when a new debounced query arrives.',
          ios: {
            swiftUI: {
              label: 'Swift / Combine',
              filename: 'SearchPipeline.swift',
              code: `final class SearchPipeline: ObservableObject {
    @Published var query = ""
    @Published private(set) var results: [Item] = []
    private var cancellables = Set<AnyCancellable>()

    init(repo: SearchRepo) {
        $query
            .debounce(for: .milliseconds(300), scheduler: RunLoop.main)
            .removeDuplicates()
            .map { q in repo.searchPublisher(q) }
            .switchToLatest()            // Cancels prior search
            .receive(on: DispatchQueue.main)
            .assign(to: &$results)
    }
}`,
            },
          },
          android: {
            compose: {
              label: 'Kotlin Flow',
              filename: 'SearchViewModel.kt',
              code: `class SearchViewModel(repo: SearchRepo) : ViewModel() {
    private val query = MutableStateFlow("")

    @OptIn(FlowPreview::class, ExperimentalCoroutinesApi::class)
    val results: StateFlow<List<Item>> = query
        .debounce(300.milliseconds)
        .distinctUntilChanged()
        .flatMapLatest { q ->            // Cancels prior search Flow!
            repo.observeSearch(q)
        }
        .stateIn(
            scope = viewModelScope,
            started = SharingStarted.WhileSubscribed(5_000),
            initialValue = emptyList(),
        )

    fun onQueryChange(text: String) { query.value = text }
}`,
            },
          },
          annotations: [
            {
              id: 'flow-flatmaplatest',
              iosLines: [8, 11],
              androidLines: [6, 10],
              title: 'flatMapLatest ↔ Combine switchToLatest()',
              explanation:
                'When a new debounced query arrives, flatMapLatest cancels the previous repo.observeSearch(q) Flow automatically—no manual Task or AnyCancellable tracking.',
            },
            {
              id: 'flow-statein',
              iosLines: [12, 13],
              androidLines: [11, 15],
              title: 'stateIn + WhileSubscribed(5_000)',
              explanation:
                'Converts the cold operator chain into a hot StateFlow scoped to viewModelScope, staying warm across quick rotations and pausing 5s after backgrounding.',
            },
          ],
        },
      },
      {
        id: 'lifecycle-collection-cancellation',
        heading: 'Lifecycle-Aware Collection & Cancellation Gotchas',
        paragraphs: [
          'Collecting a `StateFlow` in Compose has two APIs that look almost identical: `collectAsState()` and `collectAsStateWithLifecycle()`. Always default to `collectAsStateWithLifecycle()` (from `androidx.lifecycle:lifecycle-runtime-compose`). Plain `collectAsState()` is platform-agnostic and stays subscribed even when the Android Activity is `STOPPED` in the background—meaning your `WhileSubscribed(5_000)` upstream GPS, WebSocket, or Room Flow never shuts down! In legacy Views/Fragments, the exact equivalent is `viewLifecycleOwner.lifecycleScope.launch { viewLifecycleOwner.repeatOnLifecycle(Lifecycle.State.STARTED) { ... } }`.',
          'Second, remember that Kotlin coroutine cancellation—just like Swift `Task` cancellation—is **cooperative**. Built-in suspending calls (`delay`, `withContext`, Retrofit, Room) check for cancellation automatically, but tight CPU loops must call `ensureActive()` or `yield()` periodically.',
          'Finally, beware the #1 concurrency bug in Kotlin codebases: **swallowing `CancellationException`**. Coroutines implement cancellation by throwing `CancellationException`—which inherits from `IllegalStateException` → `Exception`! If you write `try { fetch() } catch (e: Exception) { showError(e) }` (or use `kotlin.runCatching { ... }`, which catches `Throwable`!), you silently catch `CancellationException`, show a bogus error banner on screen exit, and break structured cancellation up the coroutine tree. Always rethrow `CancellationException`!',
        ],
        bulletPoints: [
          {
            label: 'collectAsStateWithLifecycle() everywhere on Android',
            detail:
              'Automatically pauses Flow collection on `ON_STOP` and resumes on `ON_START`, letting `WhileSubscribed(5_000)` release background resources.',
          },
          {
            label: 'repeatOnLifecycle(Lifecycle.State.STARTED) in Views',
            detail:
              'Never use `launchWhenStarted` (deprecated—keeps upstream producer active while paused). `repeatOnLifecycle` cancels and restarts the collection block cleanly.',
          },
          {
            label: 'NEVER swallow CancellationException',
            detail:
              'In every broad `catch (e: Exception)` inside a `suspend` function, immediately add `if (e is CancellationException) throw e`. Be equally careful with `runCatching { ... }` in coroutines!',
          },
          {
            label: 'Cooperative CPU loops',
            detail:
              'Call `currentCoroutineContext().ensureActive()` inside CPU-heavy loops (just like `try Task.checkCancellation()` in Swift).',
          },
        ],
        callout: {
          kind: 'gotcha',
          title: 'kotlin.runCatching Swallows CancellationException!',
          body: 'Kotlin’s standard `runCatching { suspendCall() }` catches `Throwable`, including `CancellationException`. If a coroutine is canceled mid-flight, `runCatching` converts cancellation into `Result.failure(CancellationException)` instead of propagating cancellation! Always rethrow `CancellationException` (or write a tiny project-wide `suspendRunCatching` helper).',
        },
        comparison: {
          id: 'lifecycle-collection-cancellation-code',
          title: 'Safe Collection & Cancellation Handling',
          caption:
            'Always rethrow CancellationException in suspend catch blocks, and collect Flows lifecycle-safely in both Compose and Views.',
          ios: {
            swiftUI: {
              label: 'SwiftUI',
              filename: 'SyncView.swift',
              code: `struct SyncView: View {
    let syncer: SyncService
    @State private var error: String?

    var body: some View {
        SyncStatus(error: error)
            .task { // Auto-cancels when view disappears
                do {
                    try await syncer.syncAll()
                } catch is CancellationError {
                    // Never treat cancellation as a user-facing error!
                    return
                } catch {
                    self.error = error.localizedDescription
                }
            }
    }
}`,
            },
            uiKit: {
              label: 'UIKit',
              filename: 'SyncViewController.swift',
              code: `final class SyncViewController: UIViewController {
    private var streamTask: Task<Void, Never>?

    override func viewWillAppear(_ animated: Bool) {
        super.viewWillAppear(animated)
        streamTask = Task {
            for await state in viewModel.states {
                render(state)
            }
        }
    }

    override func viewDidDisappear(_ animated: Bool) {
        super.viewDidDisappear(animated)
        streamTask?.cancel()
    }
}`,
            },
          },
          android: {
            compose: {
              label: 'Jetpack Compose',
              filename: 'SyncScreen.kt',
              code: `@Composable
fun SyncScreen(viewModel: SyncViewModel) {
    // Stops collecting in background (ON_STOP) unlike collectAsState()!
    val uiState by viewModel.uiState.collectAsStateWithLifecycle()
    SyncStatus(uiState)
}

suspend fun safeSync(syncer: SyncService): SyncResult = try {
    SyncResult.Success(syncer.syncAll())
} catch (e: CancellationException) {
    throw e // CRITICAL: rethrow so structured concurrency cancels!
} catch (e: Exception) {
    SyncResult.Failure(e.message ?: "Unknown error")
}`,
            },
            views: {
              label: 'Android Views',
              filename: 'SyncFragment.kt',
              code: `class SyncFragment : Fragment(R.layout.fragment_sync) {
    override fun onViewCreated(view: View, savedInstanceState: Bundle?) {
        super.onViewCreated(view, savedInstanceState)
        // Always use viewLifecycleOwner + repeatOnLifecycle(STARTED)!
        viewLifecycleOwner.lifecycleScope.launch {
            viewLifecycleOwner.repeatOnLifecycle(Lifecycle.State.STARTED) {
                viewModel.uiState.collect { state -> render(state) }
            }
        }
    }
}`,
            },
          },
          annotations: [
            {
              id: 'cancel-lifecycle-collect',
              iosLines: [7, 7],
              androidLines: [3, 4],
              title: 'Lifecycle-Aware Collection',
              explanation:
                'collectAsStateWithLifecycle() automatically unsubscribes when the Activity stops (backgrounded) and resubscribes on start—pairing directly with WhileSubscribed(5_000).',
            },
            {
              id: 'cancel-rethrow',
              iosLines: [10, 15],
              androidLines: [8, 14],
              title: 'Rethrow CancellationException Before Broad catch',
              explanation:
                'Because CancellationException extends Exception in Kotlin, catching Exception without rethrowing CancellationException breaks parent scope cancellation and leaks bogus UI errors.',
            },
          ],
        },
      },
    ],
    checkIn: [
      {
        id: 'm5-q1-while-subscribed',
        prompt:
          'Why is `SharingStarted.WhileSubscribed(5_000)` the standard policy for `stateIn(...)` in Android ViewModels?',
        options: [
          'It caches results on disk for 5 seconds so they survive Process Death.',
          'It keeps the upstream Flow active during brief Activity recreations (~100ms rotation) while shutting it down 5 seconds after backgrounding to save battery.',
          'It throttles UI recompositions to once every 5 seconds.',
          'It automatically retries failed network calls for up to 5 seconds.',
        ],
        correctIndex: 1,
        explanation:
          'On screen rotation, the old Activity unsubscribes and the new Activity resubscribes within ~100ms—well inside the 5,000ms grace window—preventing redundant upstream restarts. When the user truly backgrounds the app, the upstream shuts down after 5 seconds.',
      },
      {
        id: 'm5-q2-cancellation-swallow',
        prompt:
          'Spot the concurrency bug in this Kotlin repository method called inside `viewModelScope.launch`:',
        codeSnippet: {
          language: 'kotlin',
          code: `suspend fun refresh(): Boolean = try {
    api.fetchLatest()
    true
} catch (e: Exception) {
    logger.error("Refresh failed", e)
    false
}`,
        },
        options: [
          'suspend functions cannot use try/catch blocks.',
          'Swallowing `CancellationException` inside `catch (e: Exception)` breaks structured cancellation and logs false errors when the user leaves the screen.',
          'logger.error() must be called inside `withContext(Dispatchers.Main)`.',
          'Returning Boolean from a suspend function leaks the Continuation.',
        ],
        correctIndex: 1,
        explanation:
          'Kotlin cancellation throws `CancellationException`, which is a subclass of `Exception`. Catching `Exception` without rethrowing `CancellationException` prevents the coroutine from cancelling cleanly and logs spurious failures whenever `viewModelScope` cancels.',
      },
      {
        id: 'm5-q3-stateflow-conflation',
        prompt:
          'You hold `private val _state = MutableStateFlow(UiState(tags = mutableListOf("a")))`. You run `_state.value.tags.add("b")` and then assign `_state.value = _state.value`. What do downstream Compose collectors receive?',
        options: [
          'A new emission containing ["a", "b"] immediately.',
          'Nothing—StateFlow compares `old == new` (same instance & equal), deduplicates the emission, and never notifies collectors.',
          'A ConcurrentModificationException thrown by MutableStateFlow.',
          'Two emissions: one for the list mutation and one for the assignment.',
        ],
        correctIndex: 1,
        explanation:
          'StateFlow checks structural equality (`old == new`) before emitting and drops equal values. Because the object was mutated in place and reassigned to itself, `old == new` is true and collectors never wake up. Always emit a new immutable copy via `_state.update { it.copy(tags = it.tags + "b") }`.',
      },
      {
        id: 'm5-q4-collect-lifecycle',
        prompt:
          'A screen collects a GPS-backed `StateFlow` using `SharingStarted.WhileSubscribed(5_000)`. The user taps Home to background the app, yet GPS stays active indefinitely. What is the most likely cause in the Compose UI?',
        options: [
          'The UI used `collectAsState()` instead of `collectAsStateWithLifecycle()`, keeping the collector active while the Activity is STOPPED.',
          'ViewModel’s `onCleared()` was not called when pressing Home, which is a bug in Android.',
          'StateFlow cannot be stopped once started.',
          'LaunchedEffect was missing a `Dispatchers.IO` parameter.',
        ],
        correctIndex: 0,
        explanation:
          'Plain `collectAsState()` does not observe Android’s `Lifecycle`—it stays subscribed while the Activity is in the background (`STOPPED`), so `WhileSubscribed(5_000)` never sees 0 subscribers. Switching to `collectAsStateWithLifecycle()` unsubscribes on `ON_STOP` so GPS shuts down cleanly after 5 seconds.',
      },
    ],
  },
];
