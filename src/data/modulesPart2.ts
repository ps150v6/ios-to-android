import type { LessonModule } from '../types';

export const MODULES_PART_2: LessonModule[] = [
  // ============================================================================
  // MODULE 6: Navigation, Back Stack & Deep Links
  // ============================================================================
  {
    id: 'navigation-deeplinks',
    number: 6,
    title: 'Navigation, Back Stack & Deep Links',
    shortTitle: 'Navigation & Back Stack',
    subtitle:
      'Type-safe NavHost graphs, universal system back, predictive gestures, and Intent-driven deep linking.',
    track: 'platform-architecture',
    estimatedMinutes: 24,
    iosAnalogueSummary:
      'NavigationStack & UINavigationController → NavHost + NavController, plus Android’s universal system Back gesture',
    keyTakeaways: [
      'Navigation Compose 2.8+ replaces error-prone string routes with @Serializable route objects and data classes—your exact equivalent to SwiftUI Hashable NavigationPath enums.',
      'Pass lightweight IDs across routes rather than full domain models; routes serialize into a Bundle to survive process death.',
      'Unlike iOS, Android has a universal system Back button/gesture. Handle custom interception declaratively with BackHandler(enabled = ...) so Predictive Back animations keep working.',
      'Use popUpTo + launchSingleTop + saveState/restoreState to manage multi-tab back stacks without duplicate destinations.',
      'App Links (assetlinks.json + autoVerify="true") mirror iOS Universal Links, and Navigation Compose synthesizes the parent back stack automatically on deep link entry.',
    ],
    sections: [
      {
        id: 'nav-host-type-safe-routes',
        heading: 'Navigation Compose & Type-Safe Routes',
        paragraphs: [
          'In SwiftUI you declare a NavigationStack bound to a NavigationPath (or typed array of Hashable routes) and register destinations with .navigationDestination(for:). In UIKit you push and pop UIViewControllers on a UINavigationController—often coordinated by a Router or Coordinator object. In Jetpack Compose, the equivalent pair is NavHost (the container displaying the current destination) and NavController (the stateful stack controller created via rememberNavController()).',
          'Modern Navigation Compose (2.8+) brings compile-time type safety using Kotlin Serialization. Instead of concatenating brittle URI strings like "detail/$itemId", you define @Serializable data object and data class routes. Each destination extracts its typed arguments via backStackEntry.toRoute<Detail>()—or directly inside a ViewModel via savedStateHandle.toRoute<Detail>().',
          'Back stack mutations look more declarative than UIKit’s setViewControllers(_:animated:). Passing a builder lambda to navController.navigate(route) lets you pop intermediate screens with popUpTo<Route>(), prevent duplicate top entries with launchSingleTop = true, and preserve per-tab back stacks with saveState = true / restoreState = true (mirroring UITabBarController preserving each tab’s UINavigationController).',
        ],
        bulletPoints: [
          {
            label: 'NavHost & NavGraph',
            detail:
              'Declares the startDestination and maps each @Serializable route type to a composable<Route> { ... } destination—like NavigationStack + .navigationDestination(for:).',
          },
          {
            label: 'launchSingleTop = true',
            detail:
              'Prevents pushing a second copy of a destination if it is already on top of the stack (e.g., double-tapping a notification or bottom-tab item).',
          },
          {
            label: 'popUpTo + saveState / restoreState',
            detail:
              'Pops back to a graph root while serializing the popped tab’s back stack and ViewModel state, restoring it when the user switches back.',
          },
          {
            label: 'Hoist NavController calls as lambdas',
            detail:
              'Never pass NavController directly into leaf Composables. Pass event callbacks like onItemClick: (String) -> Unit so screens stay previewable and unit-testable.',
          },
        ],
        callout: {
          kind: 'mental-model',
          title: 'Pass IDs, Not Full Objects, Between Routes',
          body: 'Route arguments are serialized into an Android Bundle (which has a ~1 MB Binder transaction limit) so the back stack survives configuration changes and process death. Just like storing lightweight Codable IDs in a SwiftUI NavigationPath and resolving models from a Repository/Cache, pass itemId: String and fetch details in the destination’s ViewModel.',
        },
        comparison: {
          id: 'nav-type-safe-comparison',
          title: 'Type-Safe Stack Navigation & Bottom-Tab Back Stack Control',
          caption:
            'Compare typed routes, argument extraction, and stack deduplication across iOS and Android.',
          ios: {
            swiftUI: {
              label: 'SwiftUI',
              filename: 'AppNavigation.swift',
              code: `enum AppRoute: Hashable {
    case feed
    case detail(itemId: String)
}

struct RootNavView: View {
    @State private var path = NavigationPath()

    var body: some View {
        NavigationStack(path: $path) {
            FeedScreen(onSelect: { id in
                path.append(AppRoute.detail(itemId: id))
            })
            .navigationDestination(for: AppRoute.self) { route in
                switch route {
                case .feed:
                    FeedScreen(onSelect: { path.append(AppRoute.detail(itemId: $0)) })
                case .detail(let itemId):
                    DetailScreen(itemId: itemId, onBackToRoot: {
                        path.removeLast(path.count)
                    })
                }
            }
        }
    }
}`,
            },
            uiKit: {
              label: 'UIKit',
              filename: 'AppCoordinator.swift',
              code: `final class AppCoordinator {
    let navController: UINavigationController

    init(navController: UINavigationController) {
        self.navController = navController
    }

    func start() {
        let feedVC = FeedViewController(onSelect: { [weak self] id in
            self?.showDetail(itemId: id)
        })
        navController.setViewControllers([feedVC], animated: false)
    }

    func showDetail(itemId: String) {
        if let top = navController.topViewController as? DetailViewController,
           top.itemId == itemId {
            return // launchSingleTop equivalent
        }
        let detailVC = DetailViewController(itemId: itemId, onBackToRoot: { [weak self] in
            self?.navController.popToRootViewController(animated: true)
        })
        navController.pushViewController(detailVC, animated: true)
    }
}`,
            },
          },
          android: {
            compose: {
              label: 'Jetpack Compose',
              filename: 'AppNavHost.kt',
              code: `@Serializable data object Feed
@Serializable data class Detail(val itemId: String)

@Composable
fun AppNavHost(
    navController: NavHostController = rememberNavController(),
) {
    NavHost(navController = navController, startDestination = Feed) {
        composable<Feed> {
            FeedScreen(onSelect = { id ->
                navController.navigate(Detail(itemId = id)) {
                    launchSingleTop = true
                }
            })
        }
        composable<Detail> { backStackEntry ->
            val route = backStackEntry.toRoute<Detail>()
            DetailScreen(
                itemId = route.itemId,
                onBackToRoot = {
                    navController.popBackStack<Feed>(inclusive = false)
                },
            )
        }
    }
}`,
            },
            views: {
              label: 'Legacy Views (Nav XML + Safe Args)',
              filename: 'FeedFragment.kt',
              code: `// Generated from res/navigation/nav_graph.xml via Safe Args plugin
class FeedFragment : Fragment(R.layout.fragment_feed) {

    private fun openDetail(itemId: String) {
        val action = FeedFragmentDirections
            .actionFeedToDetail(itemId = itemId)
        val options = navOptions {
            launchSingleTop = true
        }
        findNavController().navigate(action, options)
    }
}

class DetailFragment : Fragment(R.layout.fragment_detail) {
    // Type-safe argument delegate generated by Safe Args
    private val args: DetailFragmentArgs by navArgs()

    override fun onViewCreated(view: View, savedInstanceState: Bundle?) {
        super.onViewCreated(view, savedInstanceState)
        renderItem(args.itemId)
    }

    private fun popToFeed() {
        findNavController().popBackStack(R.id.feedFragment, false)
    }
}`,
            },
          },
          annotations: [
            {
              id: 'nav-route-def',
              iosLines: [1, 4],
              androidLines: [1, 2],
              title: 'Typed Route Definitions',
              explanation:
                'SwiftUI uses a Hashable enum; Navigation Compose 2.8+ uses @Serializable data objects/classes so Navigation can persist arguments into a Bundle automatically.',
            },
            {
              id: 'nav-push',
              iosLines: [11, 13],
              androidLines: [10, 14],
              title: 'Pushing & Deduplicating Destinations',
              explanation:
                'Appending to NavigationPath pushes unconditionally; Compose’s navigate() builder adds launchSingleTop = true to prevent duplicate top entries from rapid taps.',
            },
            {
              id: 'nav-extract-pop',
              iosLines: [18, 21],
              androidLines: [16, 24],
              title: 'Extracting Arguments & Popping to Root',
              explanation:
                'backStackEntry.toRoute<Detail>() deserializes arguments safely (just like pattern-matching .detail(let itemId)), and popBackStack<Feed>(inclusive = false) mirrors popping to root.',
            },
          ],
        },
      },
      {
        id: 'system-back-predictive-back',
        heading: 'The System Back Button & Predictive Back',
        paragraphs: [
          'One of the biggest UX differences between iOS and Android is the universal System Back gesture (swiping inward from either the left or right screen edge, or tapping the 3-button navigation bar). On iOS, navigation back is app-owned: a top-left back button, UINavigationController’s left-edge swipe, or interactive sheet dismissal. On Android, System Back works everywhere—closing keyboards, dismissing dialogs, collapsing search views, popping NavHost routes, and finally returning to the home screen.',
          'When you need to intercept Back (for example, prompting "Discard unsaved edits?"), Compose provides BackHandler(enabled = hasUnsavedChanges) { ... }, backed by Activity’s OnBackPressedDispatcher. Under the hood, callbacks form a LIFO stack: the most recently composed enabled BackHandler wins.',
          'Starting with Android 14/15, Predictive Back animates a live peek of the previous screen (or home screen) while the user’s finger is still dragging. Because the OS must know before the gesture starts whether your app will intercept it, Android deprecated overriding Activity.onBackPressed(). You MUST toggle BackHandler(enabled = ...) reactively—or use PredictiveBackHandler to drive custom in-app progress animations as the user swipes.',
        ],
        bulletPoints: [
          {
            label: 'BackHandler(enabled = condition)',
            detail:
              'Only intercept when condition is true. When false, the handler unregisters automatically so NavHost and Predictive Back take over smoothly.',
          },
          {
            label: 'PredictiveBackHandler',
            detail:
              'Receives a Flow<BackEventCompat> emitting swipe progress (0f..1f) and edge direction so you can animate scaling/translating custom sheets interactively.',
          },
          {
            label: 'Up vs. Back Distinction',
            detail:
              'Top-bar "Up" arrow navigates strictly within your app’s hierarchy (navController.navigateUp()); System Back follows chronological history across apps.',
          },
        ],
        callout: {
          kind: 'gotcha',
          title: 'Never Write BackHandler(enabled = true) with an Internal if-Check',
          body: 'Writing BackHandler(enabled = true) { if (hasEdits) showDialog() else navController.popBackStack() } breaks Android’s Predictive Back gesture because the system thinks you are always intercepting. Always bind enabled directly to your state: BackHandler(enabled = hasEdits) { showDialog = true }.',
        },
        comparison: {
          id: 'back-handler-comparison',
          title: 'Intercepting Unsaved Changes on Back / Dismiss',
          caption:
            'iOS guards modal dismissal and toolbar Cancel; Android hooks into the universal System Back dispatcher.',
          ios: {
            swiftUI: {
              label: 'SwiftUI',
              filename: 'EditorScreen.swift',
              code: `struct EditorScreen: View {
    @State private var text = ""
    @State private var showDiscardAlert = false
    @Environment(\\.dismiss) private var dismiss

    private var hasUnsavedChanges: Bool { !text.isEmpty }

    var body: some View {
        TextEditor(text: $text)
            .interactiveDismissDisabled(hasUnsavedChanges)
            .navigationBarBackButtonHidden(hasUnsavedChanges)
            .toolbar {
                if hasUnsavedChanges {
                    ToolbarItem(placement: .topBarLeading) {
                        Button("Back") { showDiscardAlert = true }
                    }
                }
            }
            .alert("Discard draft?", isPresented: $showDiscardAlert) {
                Button("Discard", role: .destructive) { dismiss() }
                Button("Keep Editing", role: .cancel) {}
            }
    }
}`,
            },
            uiKit: {
              label: 'UIKit',
              filename: 'EditorViewController.swift',
              code: `final class EditorViewController: UIViewController,
    UIAdaptivePresentationControllerDelegate {

    var hasUnsavedChanges = false {
        didSet { isModalInPresentation = hasUnsavedChanges }
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        presentationController?.delegate = self
        navigationItem.leftBarButtonItem = UIBarButtonItem(
            title: "Close", style: .plain, target: self, action: #selector(handleClose)
        )
    }

    func presentationControllerDidAttemptToDismiss(
        _ presentationController: UIPresentationController
    ) {
        presentDiscardAlert()
    }

    @objc private func handleClose() {
        hasUnsavedChanges ? presentDiscardAlert() : dismiss(animated: true)
    }
}`,
            },
          },
          android: {
            compose: {
              label: 'Jetpack Compose',
              filename: 'EditorScreen.kt',
              code: `@Composable
fun EditorScreen(onNavigateBack: () -> Unit) {
    var text by rememberSaveable { mutableStateOf("") }
    var showDiscardDialog by remember { mutableStateOf(false) }
    val hasUnsavedChanges = text.isNotEmpty()

    // Declaratively enabled: allows Predictive Back when false
    BackHandler(enabled = hasUnsavedChanges) {
        showDiscardDialog = true
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Edit Note") },
                navigationIcon = {
                    IconButton(onClick = {
                        if (hasUnsavedChanges) showDiscardDialog = true
                        else onNavigateBack()
                    }) { Icon(Icons.AutoMirrored.Filled.ArrowBack, "Back") }
                },
            )
        },
    ) { padding ->
        OutlinedTextField(
            value = text,
            onValueChange = { text = it },
            modifier = Modifier.padding(padding).fillMaxSize(),
        )
    }

    if (showDiscardDialog) {
        AlertDialog(
            onDismissRequest = { showDiscardDialog = false },
            title = { Text("Discard draft?") },
            confirmButton = {
                TextButton(onClick = onNavigateBack) { Text("Discard") }
            },
            dismissButton = {
                TextButton(onClick = { showDiscardDialog = false }) { Text("Keep Editing") }
            },
        )
    }
}`,
            },
            views: {
              label: 'Legacy Views (OnBackPressedDispatcher)',
              filename: 'EditorFragment.kt',
              code: `class EditorFragment : Fragment(R.layout.fragment_editor) {
    private var hasUnsavedChanges = false

    private val backCallback = object : OnBackPressedCallback(false) {
        override fun handleOnBackPressed() {
            showDiscardDialog()
        }
    }

    override fun onViewCreated(view: View, savedInstanceState: Bundle?) {
        super.onViewCreated(view, savedInstanceState)
        // Always scope to viewLifecycleOwner so callback unregisters in onDestroyView!
        requireActivity().onBackPressedDispatcher.addCallback(
            viewLifecycleOwner,
            backCallback,
        )
    }

    private fun onTextChanged(newText: String) {
        hasUnsavedChanges = newText.isNotEmpty()
        backCallback.isEnabled = hasUnsavedChanges
    }
}`,
            },
          },
          annotations: [
            {
              id: 'back-enable-guard',
              iosLines: [10, 11],
              androidLines: [8, 10],
              title: 'Reactive Interception Guard',
              explanation:
                'SwiftUI disables swipe dismissal and hides the default back button when dirty. Compose binds BackHandler(enabled = hasUnsavedChanges) so System Back only intercepts when edits exist.',
            },
            {
              id: 'back-top-bar',
              iosLines: [12, 18],
              androidLines: [14, 22],
              title: 'Synchronizing Top-Bar Navigation Icon',
              explanation:
                'BackHandler intercepts the system Back button/gesture, not your TopAppBar’s navigationIcon click—route both through the same guard.',
            },
            {
              id: 'back-alert',
              iosLines: [19, 22],
              androidLines: [32, 43],
              title: 'Declarative Confirmation Dialog',
              explanation:
                'Instead of an .alert modifier toggled by a Binding, Compose conditionally composes AlertDialog when showDiscardDialog is true.',
            },
          ],
        },
      },
      {
        id: 'modals-sheets-deeplinks',
        heading: 'Modals, Bottom Sheets, Intents & App Links',
        paragraphs: [
          'Material 3 Compose treats sheets and dialogs as ordinary composables driven by state: if (selectedItem != null) { ModalBottomSheet(onDismissRequest = ...) { ... } }. This feels remarkably close to SwiftUI’s .sheet(item:) and UIKit’s UISheetPresentationController (with sheetState.partialExpand() mirroring .medium() detents). If a modal needs its own ViewModel or deep-linkable back-stack entry, Navigation Compose also supports dialog<Route> { ... } destinations inside NavHost.',
          'For cross-app navigation and deep links, Android uses Intents—typed messaging envelopes that either target a specific component (explicit Intent) or ask the OS to resolve an action like sharing text (Intent.ACTION_SEND, equivalent to ShareLink / UIActivityViewController) or opening a URL (Intent.ACTION_VIEW).',
          'Verified HTTP deep links work almost identically to iOS Universal Links. Instead of hosting apple-app-site-association and registering Associated Domains entitlements, you host /.well-known/assetlinks.json with your app’s SHA-256 signing certificate fingerprint and declare <intent-filter android:autoVerify="true"> in AndroidManifest.xml. Inside NavHost, attach navDeepLink<Detail>(basePath = "https://example.com/items") to map the URL path and query parameters directly into your @Serializable route.',
        ],
        bulletPoints: [
          {
            label: 'ModalBottomSheet + rememberModalBottomSheetState()',
            detail:
              'Material 3 equivalent of .sheet + .presentationDetents([.medium, .large]). Always call sheetState.hide() inside a coroutine before setting state to null for a smooth exit animation.',
          },
          {
            label: 'App Links (assetlinks.json)',
            detail:
              'Android’s exact counterpart to iOS Universal Links (AASA). Without autoVerify="true" and a valid assetlinks.json, Android prompts the user with a browser disambiguation sheet.',
          },
          {
            label: 'Implicit Intents',
            detail:
              'Launch system pickers, email, maps, or share sheets without coupling to a specific app package (e.g., Intent.createChooser(sendIntent, null)).',
          },
        ],
        callout: {
          kind: 'pro-tip',
          title: 'Automatic Synthetic Back Stack on Deep Links',
          body: 'When a user taps a deep link directly into Detail(itemId = "42") from Gmail or Slack, Navigation Compose automatically constructs a synthetic back stack with your graph’s startDestination (Feed) underneath Detail. Pressing Back lands cleanly on Feed instead of exiting your app.',
        },
        comparison: {
          id: 'deeplink-sheet-comparison',
          title: 'Deep Link Routing & Modal Bottom Sheets',
          caption:
            'Mapping verified HTTPS URLs into typed routes and presenting reactive bottom sheets.',
          ios: {
            swiftUI: {
              label: 'SwiftUI',
              filename: 'DeepLinkAndSheet.swift',
              code: `struct RootView: View {
    @State private var path = NavigationPath()
    @State private var shareItem: FeedItem?

    var body: some View {
        NavigationStack(path: $path) {
            FeedScreen(onShare: { shareItem = $0 })
                .navigationDestination(for: AppRoute.self) { /* ... */ }
        }
        .onOpenURL { url in
            // Universal Link: https://example.com/items/42
            if url.pathComponents.count == 3,
               url.pathComponents[1] == "items" {
                path.append(AppRoute.detail(itemId: url.pathComponents[2]))
            }
        }
        .sheet(item: $shareItem) { item in
            ShareOptionsSheet(item: item)
                .presentationDetents([.medium, .large])
        }
    }
}`,
            },
            uiKit: {
              label: 'UIKit',
              filename: 'SceneDelegate.swift',
              code: `func scene(
    _ scene: UIScene,
    continue userActivity: NSUserActivity
) {
    guard userActivity.activityType == NSUserActivityTypeBrowsingWeb,
          let url = userActivity.webpageURL,
          url.pathComponents.count == 3 else { return }
    coordinator.showDetail(itemId: url.pathComponents[2])
}

func presentShareSheet(for item: FeedItem, from vc: UIViewController) {
    let sheetVC = ShareSheetViewController(item: item)
    if let sheet = sheetVC.sheetPresentationController {
        sheet.detents = [.medium(), .large()]
        sheet.prefersGrabberVisible = true
    }
    vc.present(sheetVC, animated: true)
}`,
            },
          },
          android: {
            compose: {
              label: 'Jetpack Compose',
              filename: 'DeepLinkAndSheet.kt',
              code: `// Matches https://example.com/items/42 automatically!
composable<Detail>(
    deepLinks = listOf(
        navDeepLink<Detail>(basePath = "https://example.com/items")
    ),
) { backStackEntry ->
    val detail = backStackEntry.toRoute<Detail>()
    var showShareSheet by remember { mutableStateOf(false) }
    val sheetState = rememberModalBottomSheetState()

    DetailScreen(
        itemId = detail.itemId,
        onShareClick = { showShareSheet = true },
    )

    if (showShareSheet) {
        ModalBottomSheet(
            onDismissRequest = { showShareSheet = false },
            sheetState = sheetState,
        ) {
            ShareOptionsSheet(itemId = detail.itemId)
        }
    }
}`,
            },
            views: {
              label: 'Legacy Views (Manifest + BottomSheetDialogFragment)',
              filename: 'ShareBottomSheetFragment.kt',
              code: `// In res/navigation/nav_graph.xml inside <fragment android:id="@+id/detailFragment">:
// <deepLink app:uri="https://example.com/items/{itemId}" />

class ShareBottomSheetFragment : BottomSheetDialogFragment() {
    private var _binding: SheetShareBinding? = null
    private val binding get() = _binding!!

    override fun onCreateView(
        inflater: LayoutInflater,
        container: ViewGroup?,
        savedInstanceState: Bundle?,
    ): View {
        _binding = SheetShareBinding.inflate(inflater, container, false)
        return binding.root
    }

    override fun onDestroyView() {
        super.onDestroyView()
        _binding = null
    }
}`,
            },
          },
          annotations: [
            {
              id: 'deeplink-match',
              iosLines: [10, 16],
              androidLines: [2, 6],
              title: 'Declarative URL-to-Route Mapping',
              explanation:
                'Instead of manually parsing url.pathComponents in .onOpenURL, navDeepLink<Detail>(basePath = ...) automatically maps path segments matching Detail’s constructor properties.',
            },
            {
              id: 'sheet-state',
              iosLines: [3, 3],
              androidLines: [8, 9],
              title: 'Sheet Presentation State',
              explanation:
                'Compose pairs a boolean/nullable item state with rememberModalBottomSheetState() to control partial/full expansion and programmatic hide animations.',
            },
            {
              id: 'sheet-render',
              iosLines: [17, 20],
              androidLines: [16, 23],
              title: 'Conditional Sheet Composition',
              explanation:
                'ModalBottomSheet is composed conditionally and notifies you via onDismissRequest when the user swipes down, taps the scrim, or presses System Back.',
            },
          ],
        },
      },
    ],
    checkIn: [
      {
        id: 'nav-q1',
        prompt:
          'You want to pass a rich Article object (with 40 KB of HTML body and cached comments) from FeedScreen to DetailScreen in Navigation Compose. What is the recommended Android architecture pattern?',
        options: [
          'Annotate Article with @Serializable and pass the entire object directly in the Detail route.',
          'Store the Article in a companion object global singleton before calling navigate().',
          'Pass only articleId: String in @Serializable data class Detail(val articleId: String) and load the Article from a Repository in DetailViewModel.',
          'Serialize Article to JSON and pass it via an implicit Intent extra.',
        ],
        correctIndex: 2,
        explanation:
          'Navigation arguments are persisted in a Bundle (~1 MB Binder limit) to survive process death. Passing lightweight IDs keeps routes small and ensures the destination observes the single source of truth from your Repository.',
      },
      {
        id: 'nav-q2',
        prompt:
          'Why does the following Compose code break Android’s Predictive Back gesture animation?',
        codeSnippet: {
          language: 'kotlin',
          code: `BackHandler(enabled = true) {
    if (uiState.hasUnsavedDraft) {
        showDiscardDialog = true
    } else {
        navController.popBackStack()
    }
}`,
        },
        options: [
          'BackHandler cannot call navController.popBackStack() from inside its lambda.',
          'Setting enabled = true unconditionally tells the OS your app always intercepts Back, preventing the system from previewing the previous screen while dragging.',
          'BackHandler only works in XML Fragments, not Jetpack Compose.',
          'BackHandler must be placed inside a LaunchedEffect block.',
        ],
        correctIndex: 1,
        explanation:
          'Predictive Back decides whether to animate a peek of the previous destination before the swipe finishes. Always bind enabled = uiState.hasUnsavedDraft so the handler is inactive when no interception is needed.',
      },
      {
        id: 'nav-q3',
        prompt:
          'A user rapidly double-taps a list row that calls navController.navigate(Detail(id)). Which NavOptions setting prevents two identical Detail screens from stacking on top of each other?',
        options: [
          'restoreState = true',
          'inclusive = true',
          'launchSingleTop = true',
          'saveState = true',
        ],
        correctIndex: 2,
        explanation:
          'launchSingleTop = true instructs NavController not to push a new copy of a destination if it is already at the top of the back stack.',
      },
      {
        id: 'nav-q4',
        prompt:
          'What is the Android equivalent of hosting apple-app-site-association (AASA) + Associated Domains for iOS Universal Links?',
        options: [
          'Hosting /.well-known/assetlinks.json with your signing cert SHA-256 and declaring <intent-filter android:autoVerify="true"> in AndroidManifest.xml.',
          'Adding a custom URL scheme in Info.plist and handling it in onOpenURL.',
          'Registering a BroadcastReceiver for ACTION_VIEW in Application.onCreate().',
          'Enabling launchSingleTop on the root Activity in build.gradle.kts.',
        ],
        correctIndex: 0,
        explanation:
          'Android App Links verify domain ownership via /.well-known/assetlinks.json paired with android:autoVerify="true" on the Activity’s intent filter, bypassing the browser chooser dialog.',
      },
    ],
  },

  // ============================================================================
  // MODULE 7: Architecture & Dependency Injection (Hilt/Dagger)
  // ============================================================================
  {
    id: 'architecture-di',
    number: 7,
    title: 'Architecture & Dependency Injection (Hilt/Dagger)',
    shortTitle: 'Architecture & Hilt DI',
    subtitle:
      'Unidirectional Data Flow, compile-time Dagger/Hilt graphs, scopes, and multi-module Gradle boundaries.',
    track: 'platform-architecture',
    estimatedMinutes: 26,
    iosAnalogueSummary:
      'MVVM/TCA + Protocol Injection / SwiftPM → UDF ViewModel + Hilt/Dagger compile-time graph + Gradle feature modules',
    keyTakeaways: [
      'Modern Android apps use Single-Activity Architecture with Unidirectional Data Flow (UDF): a ViewModel exposes one immutable StateFlow<UiState> sealed interface, and UI sends intents up via lambdas.',
      'Model one-off UI effects (snackbars, navigation triggers) as consumed state rather than fire-and-forget Channels/SharedFlows that can drop events during rotation.',
      'Hilt (built on Dagger 2) validates your entire dependency graph at compile time via KSP—catching missing bindings at build time rather than crashing at runtime.',
      'Prefer @Binds over @Provides when binding an interface to an @Inject-annotated implementation you own; reserve @Provides for third-party builders like Retrofit or Room.',
      'Multi-module Gradle repos split features into :api and :impl and keep :domain pure Kotlin/JVM so unit tests run in milliseconds without Android framework dependencies.',
    ],
    sections: [
      {
        id: 'udf-mvvm-architecture',
        heading: 'Modern Android Architecture: Single-Activity UDF',
        paragraphs: [
          'Google’s official Android architecture guide standardizes around three layers—UI Layer (Compose screens + lifecycle-aware ViewModel), an optional Domain Layer (reusable UseCase classes), and a Data Layer (Repositories combining remote APIs and local Room/DataStore caches as the Single Source of Truth). Almost all modern apps use Single-Activity Architecture: one MainActivity hosts the root Compose NavHost, closely matching SwiftUI’s single WindowGroup.',
          'Inside the UI layer, Unidirectional Data Flow (UDF) rules. State flows down as a single immutable StateFlow<UiState> (typically a sealed interface representing Loading, Content, and Error), while user events flow up as plain Kotlin function calls (onRefresh(), onBookmarkClick(id)). If you have used SwiftUI @Observable ViewModels or The Composable Architecture (TCA), this loop will feel immediately familiar.',
          'One subtle Android pitfall surprises iOS engineers: one-off events (like showing a Snackbar or navigating after a POST succeeds). On iOS, developers often fire a Combine PassthroughSubject or AsyncStream event. On Android, an Activity rotation can briefly unsubscribe the UI right as a SharedFlow emits, silently dropping the event. The recommended pattern is representing the event as a field on UiState (e.g., userMessage: String?) and clearing it via an explicit onMessageShown() callback.',
        ],
        bulletPoints: [
          {
            label: 'stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), Loading)',
            detail:
              'Converts a cold Repository Flow into a hot StateFlow that survives the brief (~100ms) Activity rotation gap without restarting upstream network/DB queries, then cancels 5 seconds after backgrounding.',
          },
          {
            label: 'Single-Activity Architecture',
            detail:
              'Avoids spinning up a new Activity per screen; keeps shared top bars, bottom bars, and transitions smooth inside one NavHost.',
          },
          {
            label: 'Pure-Kotlin UseCases (Optional)',
            detail:
              'Add a UseCase (with operator fun invoke(...)) when combining multiple Repositories or reusing complex business rules across ViewModels—don’t create boilerplate pass-through wrappers.',
          },
        ],
        callout: {
          kind: 'mental-model',
          title: 'Android ViewModel ≠ Generic MVVM Class',
          body: 'In iOS, a "ViewModel" is just a naming convention for an @Observable class. In Android, androidx.lifecycle.ViewModel is a framework-managed state container retained in a ViewModelStore across Activity destruction/recreation on rotation, and automatically cleared (cancelling viewModelScope) only when the user actually leaves the screen.',
        },
        comparison: {
          id: 'udf-architecture-comparison',
          title: 'Unidirectional Data Flow: ViewModel & UiState',
          caption:
            'Exposing a single immutable screen state stream from a Repository and handling user intents.',
          ios: {
            swiftUI: {
              label: 'SwiftUI (@Observable)',
              filename: 'FeedViewModel.swift',
              code: `enum FeedUiState: Equatable {
    case loading
    case content(items: [FeedItem], errorBanner: String?)
    case error(message: String)
}

@Observable
@MainActor
final class FeedViewModel {
    private let repository: FeedRepository
    private(set) var uiState: FeedUiState = .loading

    init(repository: FeedRepository) {
        self.repository = repository
    }

    func observeFeed() async {
        do {
            for try await items in repository.observeItems() {
                uiState = .content(items: items, errorBanner: nil)
            }
        } catch {
            uiState = .error(message: error.localizedDescription)
        }
    }

    func toggleBookmark(id: String) {
        Task { try? await repository.toggleBookmark(id: id) }
    }
}`,
            },
            uiKit: {
              label: 'UIKit (Combine)',
              filename: 'FeedViewModel.swift',
              code: `final class FeedViewModel {
    private let repository: FeedRepository
    private let stateSubject = CurrentValueSubject<FeedUiState, Never>(.loading)
    var uiState: AnyPublisher<FeedUiState, Never> {
        stateSubject.eraseToAnyPublisher()
    }
    private var cancellables = Set<AnyCancellable>()

    init(repository: FeedRepository) {
        self.repository = repository
        repository.itemsPublisher
            .map { FeedUiState.content(items: $0, errorBanner: nil) }
            .catch { Just(FeedUiState.error(message: $0.localizedDescription)) }
            .subscribe(stateSubject)
            .store(in: &cancellables)
    }

    func toggleBookmark(id: String) {
        Task { try? await repository.toggleBookmark(id: id) }
    }
}`,
            },
          },
          android: {
            compose: {
              label: 'Jetpack Compose (ViewModel + StateFlow)',
              filename: 'FeedViewModel.kt',
              code: `sealed interface FeedUiState {
    data object Loading : FeedUiState
    data class Content(
        val items: List<FeedItem>,
        val snackbarMessage: String? = null,
    ) : FeedUiState
    data class Error(val message: String) : FeedUiState
}

@HiltViewModel
class FeedViewModel @Inject constructor(
    private val repository: FeedRepository,
) : ViewModel() {

    private val snackbarMessage = MutableStateFlow<String?>(null)

    val uiState: StateFlow<FeedUiState> = combine(
        repository.observeItems(),
        snackbarMessage,
    ) { items, message ->
        FeedUiState.Content(items = items, snackbarMessage = message)
    }
        .catch { emit(FeedUiState.Error(it.message ?: "Unknown error")) }
        .stateIn(
            scope = viewModelScope,
            started = SharingStarted.WhileSubscribed(5_000),
            initialValue = FeedUiState.Loading,
        )

    fun onToggleBookmark(id: String) {
        viewModelScope.launch {
            runCatching { repository.toggleBookmark(id) }
                .onFailure { snackbarMessage.value = "Could not update bookmark" }
        }
    }

    fun onSnackbarShown() { snackbarMessage.value = null }
}`,
            },
            views: {
              label: 'Legacy Views (Fragment Collecting Same VM)',
              filename: 'FeedFragment.kt',
              code: `@AndroidEntryPoint
class FeedFragment : Fragment(R.layout.fragment_feed) {
    // Shares the exact same @HiltViewModel as Compose!
    private val viewModel: FeedViewModel by viewModels()

    override fun onViewCreated(view: View, savedInstanceState: Bundle?) {
        super.onViewCreated(view, savedInstanceState)
        viewLifecycleOwner.lifecycleScope.launch {
            viewLifecycleOwner.repeatOnLifecycle(Lifecycle.State.STARTED) {
                viewModel.uiState.collect { state ->
                    when (state) {
                        FeedUiState.Loading -> showSpinner()
                        is FeedUiState.Content -> renderList(state.items)
                        is FeedUiState.Error -> showError(state.message)
                    }
                }
            }
        }
    }
}`,
            },
          },
          annotations: [
            {
              id: 'udf-sealed-state',
              iosLines: [1, 5],
              androidLines: [1, 8],
              title: 'Exhaustive Sealed UI State',
              explanation:
                'Kotlin’s sealed interface maps directly to Swift’s enum with associated values, letting the UI switch exhaustively over Loading, Content, and Error states.',
            },
            {
              id: 'udf-statein',
              iosLines: [17, 25],
              androidLines: [17, 28],
              title: 'Hot StateFlow with 5-Second Grace Window',
              explanation:
                'stateIn(WhileSubscribed(5_000)) keeps the upstream DB/network Flow active across quick screen rotations without restarting, then stops collecting 5s after backgrounding.',
            },
            {
              id: 'udf-event-as-state',
              iosLines: [27, 29],
              androidLines: [30, 37],
              title: 'One-Off Messages Modeled as State',
              explanation:
                'Rather than firing a fragile one-shot Channel, the ViewModel updates snackbarMessage in UiState and clears it once the UI calls onSnackbarShown().',
            },
          ],
        },
      },
      {
        id: 'hilt-dagger-di',
        heading: 'Dagger & Hilt for iOS Engineers',
        paragraphs: [
          'In iOS, dependency injection often looks like plain initializer injection, a hand-written AppContainer, SwiftUI @Environment, or lightweight runtime containers like Swinject or Factory. Why is Dagger/Hilt ubiquitous in large Android apps? Two reasons: (1) Android’s OS instantiates Activities, Fragments, Services, and Workers via reflection with zero-arg constructors—so you cannot pass dependencies into their constructors directly—and (2) at Google scale with hundreds of modules, compile-time graph verification catches missing bindings or dependency cycles during the build instead of crashing in production.',
          'Hilt is Google’s opinionated wrapper around Dagger 2 that pre-defines Android’s standard component hierarchy (Application → ActivityRetained → ViewModel / Activity → Fragment). You annotate your Application with @HiltAndroidApp, Android framework entry points with @AndroidEntryPoint, ViewModels with @HiltViewModel, and regular classes with @Inject constructor(...).',
          'When an interface (FeedRepository) needs to resolve to a concrete class (OfflineFirstFeedRepository), or when you need to provide a third-party object you don’t own (like OkHttpClient or RoomDatabase), you declare a @Module installed in a component via @InstallIn(SingletonComponent::class).',
        ],
        bulletPoints: [
          {
            label: '@Inject constructor(...)',
            detail:
              'Tells Hilt how to construct your class AND automatically supplies all of its constructor arguments from the graph.',
          },
          {
            label: '@Binds vs. @Provides',
            detail:
              'Use abstract @Binds to map an interface to an @Inject-annotated implementation you own. Use @Provides for builders or 3rd-party classes where you cannot add @Inject to the constructor.',
          },
          {
            label: 'Hilt Scopes (@Singleton, @ActivityRetainedScoped, @ViewModelScoped)',
            detail:
              'Unscoped bindings create a new instance per injection. @Singleton lives for the app process; @ActivityRetainedScoped survives screen rotation; @ViewModelScoped lives for one ViewModel instance.',
          },
          {
            label: 'hiltViewModel() in Compose',
            detail:
              'Automatically retrieves the @HiltViewModel scoped to the current NavBackStackEntry (including its SavedStateHandle with typed route args!).',
          },
        ],
        callout: {
          kind: 'gotcha',
          title: 'Prefer @Binds Over @Provides & Watch Over-Scoping',
          body: 'Don’t slap @Singleton on every class! Scoping forces Dagger to generate DoubleCheck locking wrappers and keeps memory alive for the entire app process. Leave stateless UseCases and lightweight mappers unscoped, and always prefer @Binds over @Provides when you own the implementation—@Binds generates zero factory wrapper overhead.',
        },
        comparison: {
          id: 'hilt-di-comparison',
          title: 'Dependency Graph Wiring: Protocol DI vs. Hilt Compile-Time DI',
          caption:
            'Binding an interface to an implementation, providing a 3rd-party client, and injecting into a screen.',
          ios: {
            swiftUI: {
              label: 'SwiftUI (Container + @Environment)',
              filename: 'AppDependencies.swift',
              code: `protocol FeedRepository: Sendable {
    func observeItems() -> AsyncThrowingStream<[FeedItem], Error>
}

final class OfflineFeedRepository: FeedRepository {
    private let api: FeedAPI
    init(api: FeedAPI) { self.api = api }
    func observeItems() -> AsyncThrowingStream<[FeedItem], Error> { /* ... */ }
}

final class AppContainer {
    lazy var urlSession: URLSession = .shared
    lazy var feedAPI: FeedAPI = LiveFeedAPI(session: urlSession)
    lazy var feedRepository: FeedRepository = OfflineFeedRepository(api: feedAPI)

    @MainActor func makeFeedViewModel() -> FeedViewModel {
        FeedViewModel(repository: feedRepository)
    }
}

struct FeedRoute: View {
    @Environment(AppContainer.self) private var container
    @State private var viewModel: FeedViewModel?
    var body: some View { /* ... */ }
}`,
            },
            uiKit: {
              label: 'UIKit (Composition Root)',
              filename: 'SceneCompositionRoot.swift',
              code: `final class SceneCompositionRoot {
    private let session = URLSession.shared
    private lazy var api: FeedAPI = LiveFeedAPI(session: session)
    private lazy var repository: FeedRepository = OfflineFeedRepository(api: api)

    func makeFeedViewController() -> FeedViewController {
        let vm = FeedViewModel(repository: repository)
        return FeedViewController(viewModel: vm)
    }
}`,
            },
          },
          android: {
            compose: {
              label: 'Jetpack Compose (Hilt)',
              filename: 'DataModule.kt',
              code: `interface FeedRepository {
    fun observeItems(): Flow<List<FeedItem>>
}

class OfflineFeedRepository @Inject constructor(
    private val api: FeedApi,
) : FeedRepository {
    override fun observeItems(): Flow<List<FeedItem>> = /* ... */
}

@Module
@InstallIn(SingletonComponent::class)
abstract class RepositoryModule {
    @Binds
    @Singleton
    abstract fun bindFeedRepository(impl: OfflineFeedRepository): FeedRepository
}

@Module
@InstallIn(SingletonComponent::class)
object NetworkModule {
    @Provides
    @Singleton
    fun provideFeedApi(retrofit: Retrofit): FeedApi =
        retrofit.create(FeedApi::class.java)
}

@Composable
fun FeedRoute(viewModel: FeedViewModel = hiltViewModel()) {
    val state by viewModel.uiState.collectAsStateWithLifecycle()
    FeedScreen(state = state, onToggleBookmark = viewModel::onToggleBookmark)
}`,
            },
            views: {
              label: 'Legacy Views (@AndroidEntryPoint)',
              filename: 'MainActivity.kt',
              code: `@HiltAndroidApp
class MyApp : Application()

@AndroidEntryPoint
class MainActivity : AppCompatActivity() {
    // Field injection required only for OS-instantiated classes
    @Inject lateinit var analytics: AnalyticsClient
}

@AndroidEntryPoint
class FeedFragment : Fragment(R.layout.fragment_feed) {
    private val viewModel: FeedViewModel by viewModels()
}`,
            },
          },
          annotations: [
            {
              id: 'di-inject-ctor',
              iosLines: [5, 9],
              androidLines: [5, 9],
              title: 'Constructor Injection Registration',
              explanation:
                'Adding @Inject constructor registers OfflineFeedRepository in the Hilt graph automatically—no manual wiring inside a giant AppContainer.',
            },
            {
              id: 'di-binds-provides',
              iosLines: [11, 14],
              androidLines: [11, 26],
              title: '@Binds (Owned) vs. @Provides (3rd-Party)',
              explanation:
                'RepositoryModule uses @Binds to map the interface with zero extra boilerplate; NetworkModule uses @Provides because Retrofit builds FeedApi via a factory method.',
            },
            {
              id: 'di-consume-vm',
              iosLines: [21, 25],
              androidLines: [28, 32],
              title: 'Scoped ViewModel Lookup',
              explanation:
                'hiltViewModel() injects FeedViewModel scoped to the current NavBackStackEntry, keeping the Route composable cleanly separated from the stateless FeedScreen.',
            },
          ],
        },
      },
      {
        id: 'multi-module-architecture',
        heading: 'Multi-Module App Structure (Gradle vs. SwiftPM)',
        paragraphs: [
          'If you’ve scaled an iOS codebase using local SwiftPM packages (splitting FeatureFeedInterface, FeatureFeedImpl, CoreNetworking, and pure-Swift Domain targets), Android’s multi-module Gradle structure uses the exact same principles. Monolithic :app modules destroy build times because editing one screen invalidates Kotlin compilation and Dagger codegen across the entire app.',
          'Large Android repositories split features horizontally and vertically: :feature:feed:api exposes only navigation route keys and public interfaces, while :feature:feed:impl holds internal Composables, ViewModels, and Hilt bindings. Because Feature A depends only on :feature:b:api—never :feature:b:impl—Gradle builds feature modules in parallel and avoids cascading recompilation.',
          'Pay close attention to Gradle’s implementation vs. api dependency keywords. They map directly to Swift 6’s internal import vs. public import: declaring implementation(project(":core:network")) keeps :core:network hidden from downstream consumers, preserving strict module boundaries and dramatically improving incremental build cache hits.',
        ],
        bulletPoints: [
          {
            label: ':core:model & :domain (Pure Kotlin JVM)',
            detail:
              'Apply kotlin("jvm") instead of com.android.library. Zero Android SDK imports means unit tests execute on the host JVM in milliseconds.',
          },
          {
            label: ':feature:<name>:api vs. :feature:<name>:impl',
            detail:
              'API modules contain tiny @Serializable route contracts and public interfaces; IMPL modules stay invisible to peer features and plug into the app via Hilt multibindings (@IntoSet).',
          },
          {
            label: 'implementation vs. api in build.gradle.kts',
            detail:
              'Default to implementation everywhere. Use api only when a dependency’s types appear in your module’s public method signatures.',
          },
        ],
        callout: {
          kind: 'pro-tip',
          title: 'Keep Android & Compose Imports Out of :domain',
          body: 'Treat :domain like a pure-Swift package with no UIKit/SwiftUI imports. When :domain depends only on Kotlin stdlib and kotlinx-coroutines-core, you can run hundreds of business-logic tests with ./gradlew :domain:test in under 2 seconds.',
        },
        comparison: {
          id: 'multimodule-comparison',
          title: 'Feature API / Impl Modularization: SwiftPM vs. Gradle',
          caption:
            'Enforcing strict module boundaries and preventing transitive dependency leaks.',
          ios: {
            swiftUI: {
              label: 'SwiftPM (Package.swift)',
              filename: 'Package.swift',
              code: `// SwiftPM local package mirroring Android :api / :impl split
let package = Package(
    name: "AppModules",
    targets: [
        .target(name: "CoreDomain"), // Pure Swift, no SwiftUI/UIKit
        .target(
            name: "FeatureFeedAPI",
            dependencies: ["CoreDomain"]
        ),
        .target(
            name: "FeatureFeedImpl",
            dependencies: [
                "FeatureFeedAPI",
                "CoreDomain",
                "CoreDesignSystem",
            ]
        ),
        .testTarget(
            name: "FeatureFeedImplTests",
            dependencies: ["FeatureFeedImpl"]
        ),
    ]
)`,
            },
            uiKit: {
              label: 'UIKit Feature Boundary',
              filename: 'FeedFeatureAPI.swift',
              code: `// Module: FeatureFeedAPI (no concrete VC types leaked)
public protocol FeedFeatureBuilder {
    @MainActor func makeFeedViewController() -> UIViewController
}

// Module: FeatureFeedImpl (internal implementation details)
internal final class FeedViewController: UIViewController { /* ... */ }

public final class LiveFeedFeatureBuilder: FeedFeatureBuilder {
    private let repository: FeedRepository
    public init(repository: FeedRepository) { self.repository = repository }
    public func makeFeedViewController() -> UIViewController {
        FeedViewController(viewModel: FeedViewModel(repository: repository))
    }
}`,
            },
          },
          android: {
            compose: {
              label: 'Gradle Kotlin DSL (:feature:feed:impl)',
              filename: 'feature/feed/impl/build.gradle.kts',
              code: `plugins {
    alias(libs.plugins.android.library)
    alias(libs.plugins.kotlin.compose)
    alias(libs.plugins.hilt)
    alias(libs.plugins.ksp)
}

dependencies {
    // Public contract re-exported if needed, or kept internal
    api(project(":feature:feed:api"))

    // Hidden from downstream consumers (faster incremental builds!)
    implementation(project(":core:domain"))
    implementation(project(":core:designsystem"))
    implementation(libs.hilt.android)
    ksp(libs.hilt.compiler)

    testImplementation(libs.kotlinx.coroutines.test)
    testImplementation(libs.turbine)
}`,
            },
          },
          annotations: [
            {
              id: 'mod-api-impl',
              iosLines: [6, 17],
              androidLines: [10, 14],
              title: 'API / Impl Encapsulation',
              explanation:
                'FeatureFeedImpl depends on FeatureFeedAPI and CoreDomain—never on sibling feature implementations. Gradle’s implementation() enforces this compile-time wall.',
            },
            {
              id: 'mod-ksp',
              iosLines: [18, 21],
              androidLines: [15, 19],
              title: 'KSP Codegen & Scoped Test Dependencies',
              explanation:
                'ksp(libs.hilt.compiler) runs Kotlin Symbol Processing to generate Dagger factories at compile time; testImplementation keeps Coroutines Test and Turbine out of the release APK.',
            },
          ],
        },
      },
    ],
    checkIn: [
      {
        id: 'arch-q1',
        prompt:
          'Why do Android Activities and Fragments require @AndroidEntryPoint (field/property injection) instead of plain @Inject constructor(...) like normal Kotlin classes?',
        options: [
          'Kotlin classes cannot have constructors when using Hilt.',
          'The Android OS instantiates Activities and Fragments via reflection using a no-arg constructor, so Hilt must inject dependencies after creation.',
          '@AndroidEntryPoint makes the Activity a @Singleton across the whole app.',
          'Compose requires all ViewModels to use field injection.',
        ],
        correctIndex: 1,
        explanation:
          'Because Android’s framework instantiates Activities and Fragments itself (especially during rotation or process restoration), you cannot supply constructor parameters directly; @AndroidEntryPoint generates the member-injection hook.',
      },
      {
        id: 'arch-q2',
        prompt:
          'You own both interface UserRepository and class RealUserRepository @Inject constructor(val api: UserApi). Which Hilt binding declaration is preferred?',
        options: [
          '@Provides fun provideRepo(api: UserApi): UserRepository = RealUserRepository(api)',
          '@Binds abstract fun bindRepo(impl: RealUserRepository): UserRepository',
          'Annotate interface UserRepository directly with @Inject',
          'Pass RealUserRepository via CompositionLocalProvider',
        ],
        correctIndex: 1,
        explanation:
          '@Binds is an abstract declaration that tells Dagger to map the interface straight to the @Inject-annotated implementation without generating extra module instances or provider methods.',
      },
      {
        id: 'arch-q3',
        prompt:
          'What is the purpose of SharingStarted.WhileSubscribed(5_000) when converting a Repository Flow to a StateFlow in a ViewModel?',
        options: [
          'It caches network responses on disk for 5 seconds.',
          'It retries failed network calls every 5 seconds.',
          'It keeps the upstream Flow active across brief configuration changes (like rotation) without restarting, then unsubscribes 5 seconds after the app goes to background.',
          'It throttles UI recompositions to once every 5 seconds.',
        ],
        correctIndex: 2,
        explanation:
          'Rotation destroys and recreates the Activity in ~100–300ms. A 5-second stop timeout bridges that gap seamlessly while still conserving battery/CPU when backgrounded.',
      },
      {
        id: 'arch-q4',
        prompt:
          'In a multi-module Gradle project, Module A uses a networking helper internally without exposing any of its types in Module A’s public API. How should Module A declare that dependency?',
        options: [
          'api(project(":core:network"))',
          'implementation(project(":core:network"))',
          'ksp(project(":core:network"))',
          'testImplementation(project(":core:network"))',
        ],
        correctIndex: 1,
        explanation:
          'implementation hides the dependency from downstream modules’ compile classpaths, preventing leaky abstractions and avoiding cascading recompilations when :core:network changes.',
      },
    ],
  },

  // ============================================================================
  // MODULE 8: Legacy Views & Incremental Compose Migration
  // ============================================================================
  {
    id: 'legacy-views-interop',
    number: 8,
    title: 'Legacy Views & Incremental Compose Migration',
    shortTitle: 'Legacy Views & Interop',
    subtitle:
      'Survival guide for XML, Fragments, RecyclerView, and incremental Compose ↔ Views migration in hybrid codebases.',
    track: 'views-interop',
    estimatedMinutes: 30,
    iosAnalogueSummary:
      'UIKit + XIBs + Auto Layout + UIHostingController / UIViewRepresentable → XML + ConstraintLayout + Fragments + RecyclerView + ComposeView / AndroidView',
    keyTakeaways: [
      'Legacy Android Views are XML-first (res/layout/*.xml) paired with compile-time ViewBinding—like type-safe XIB outlets without runtime crash-prone IBOutlet strings.',
      'In ConstraintLayout, 0dp means MATCH_CONSTRAINT (stretch between constraints), NOT zero width/height!',
      'A Fragment outlives its View hierarchy while on the back stack. Always clear _binding = null in onDestroyView() and always observe Flows/LiveData on viewLifecycleOwner—never on `this`.',
      'Modern RecyclerView lists use ListAdapter + DiffUtil.ItemCallback (exact equivalent of UICollectionViewDiffableDataSource); never call notifyDataSetChanged().',
      'Migrate incrementally using ComposeView (with DisposeOnViewTreeLifecycleDestroyed) inside Fragments and AndroidView inside Compose, sharing a single ViewModel + StateFlow across both worlds.',
    ],
    sections: [
      {
        id: 'xml-viewbinding-constraintlayout',
        heading: 'XML Layouts, ViewBinding & ConstraintLayout',
        paragraphs: [
          'Even on modern Android teams actively building in Jetpack Compose, real-world production repos have years of XML View screens you will need to read, debug, and gradually migrate. Unlike UIKit teams that often abandoned Storyboards for programmatic Auto Layout, Android’s legacy View system is overwhelmingly XML-based (res/layout/item_article.xml).',
          'Forget ancient tutorials using findViewById<TextView>(R.id.title) or deprecated Kotlin Synthetics. Modern Views code uses ViewBinding: Gradle auto-generates a strongly typed binding class (ItemArticleBinding) for every XML file, exposing non-null properties for every view with an android:id—like compile-time checked IBOutlets that cannot silently disconnect.',
          'For layout containers, map your UIKit intuition directly: LinearLayout is UIStackView, FrameLayout is a plain container UIView / ZStack, and ConstraintLayout is Auto Layout flattened into a single view level (avoiding nested layout passes). Remember two essential units: dp (density-independent pixels ≈ iOS pt) for layout sizes and sp (scale-independent pixels ≈ iOS Dynamic Type) for text sizes.',
        ],
        bulletPoints: [
          {
            label: 'wrap_content vs. match_parent vs. 0dp',
            detail:
              'wrap_content = intrinsicContentSize; match_parent = fill superview; 0dp inside ConstraintLayout = MATCH_CONSTRAINT (pin start + end anchors to stretch dynamically).',
          },
          {
            label: 'Start / End Instead of Left / Right',
            detail:
              'Android uses layout_constraintStart_toEndOf instead of Left/Right for automatic RTL localization—identical to UIKit’s leadingAnchor / trailingAnchor.',
          },
          {
            label: 'R.string.* / R.dimen.* / R.drawable.*',
            detail:
              'Compile-time resource IDs generated from res/ folders (like SwiftGen or Xcode 15+ generated asset symbols), supporting qualifier buckets like values-night/ or layout-sw600dp/.',
          },
        ],
        callout: {
          kind: 'mental-model',
          title: '0dp in ConstraintLayout Means "Stretch Between Anchors"',
          body: 'iOS engineers often panic seeing android:layout_width="0dp" in XML. Inside a ConstraintLayout, 0dp is the constant MATCH_CONSTRAINT—it means "compute width solely from my Start and End constraints", exactly like pinning leadingAnchor and trailingAnchor in Auto Layout without a widthAnchor.',
        },
        comparison: {
          id: 'views-xml-layout-comparison',
          title: 'Row Layout: Auto Layout & XML ConstraintLayout vs. Declarative',
          caption:
            'Compare a flexible avatar + title/subtitle + chevron row across all four UI toolkits.',
          ios: {
            swiftUI: {
              label: 'SwiftUI',
              filename: 'ProfileRow.swift',
              code: `struct ProfileRow: View {
    let name: String
    let role: String

    var body: some View {
        HStack(spacing: 12) {
            Image(systemName: "person.circle.fill")
                .frame(width: 44, height: 44)
            VStack(alignment: .leading, spacing: 2) {
                Text(name)
                    .font(.headline)
                    .lineLimit(1)
                Text(role)
                    .font(.subheadline)
                    .foregroundStyle(.secondary)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            Image(systemName: "chevron.right")
        }
        .padding(16)
    }
}`,
            },
            uiKit: {
              label: 'UIKit (Auto Layout)',
              filename: 'ProfileRowView.swift',
              code: `final class ProfileRowView: UIView {
    private let avatar = UIImageView()
    private let textStack = UIStackView()
    private let chevron = UIImageView()

    private func setupConstraints() {
        [avatar, textStack, chevron].forEach {
            $0.translatesAutoresizingMaskIntoConstraints = false
            addSubview($0)
        }
        NSLayoutConstraint.activate([
            avatar.leadingAnchor.constraint(equalTo: leadingAnchor, constant: 16),
            avatar.centerYAnchor.constraint(equalTo: centerYAnchor),
            avatar.widthAnchor.constraint(equalToConstant: 44),
            avatar.heightAnchor.constraint(equalToConstant: 44),
            textStack.leadingAnchor.constraint(equalTo: avatar.trailingAnchor, constant: 12),
            textStack.trailingAnchor.constraint(equalTo: chevron.leadingAnchor, constant: -12),
            textStack.centerYAnchor.constraint(equalTo: centerYAnchor),
            chevron.trailingAnchor.constraint(equalTo: trailingAnchor, constant: -16),
            chevron.centerYAnchor.constraint(equalTo: centerYAnchor),
        ])
    }
}`,
            },
          },
          android: {
            compose: {
              label: 'Jetpack Compose',
              filename: 'ProfileRow.kt',
              code: `@Composable
fun ProfileRow(name: String, role: String, modifier: Modifier = Modifier) {
    Row(
        modifier = modifier
            .fillMaxWidth()
            .padding(16.dp),
        horizontalArrangement = Arrangement.spacedBy(12.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Icon(
            imageVector = Icons.Default.AccountCircle,
            contentDescription = null,
            modifier = Modifier.size(44.dp),
        )
        Column(modifier = Modifier.weight(1f)) {
            Text(
                text = name,
                style = MaterialTheme.typography.titleMedium,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
            Text(
                text = role,
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
        Icon(Icons.AutoMirrored.Filled.KeyboardArrowRight, contentDescription = null)
    }
}`,
            },
            views: {
              label: 'Legacy Views (XML + ViewBinding)',
              filename: 'view_profile_row.xml',
              code: `<!-- res/layout/view_profile_row.xml -->
<androidx.constraintlayout.widget.ConstraintLayout
    xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:app="http://schemas.android.com/apk/res-auto"
    android:layout_width="match_parent"
    android:layout_height="wrap_content"
    android:padding="16dp">

    <ImageView
        android:id="@+id/avatar"
        android:layout_width="44dp"
        android:layout_height="44dp"
        app:layout_constraintStart_toStartOf="parent"
        app:layout_constraintTop_toTopOf="parent"
        app:layout_constraintBottom_toBottomOf="parent" />

    <!-- 0dp = MATCH_CONSTRAINT: stretches between avatar and chevron -->
    <TextView
        android:id="@+id/nameText"
        android:layout_width="0dp"
        android:layout_height="wrap_content"
        android:layout_marginHorizontal="12dp"
        android:maxLines="1"
        android:ellipsize="end"
        app:layout_constraintStart_toEndOf="@id/avatar"
        app:layout_constraintEnd_toStartOf="@id/chevron"
        app:layout_constraintTop_toTopOf="parent" />

    <ImageView
        android:id="@+id/chevron"
        android:layout_width="24dp"
        android:layout_height="24dp"
        app:layout_constraintEnd_toEndOf="parent"
        app:layout_constraintTop_toTopOf="parent"
        app:layout_constraintBottom_toBottomOf="parent" />
</androidx.constraintlayout.widget.ConstraintLayout>`,
            },
          },
          annotations: [
            {
              id: 'layout-row-pad',
              iosLines: [6, 8],
              androidLines: [3, 9],
              title: 'Horizontal Stack & Spacing',
              explanation:
                'SwiftUI HStack(spacing: 12) maps to Compose Row(horizontalArrangement = Arrangement.spacedBy(12.dp)); in XML, ConstraintLayout pins siblings directly without nested LinearLayouts.',
            },
            {
              id: 'layout-flex-width',
              iosLines: [9, 17],
              androidLines: [15, 27],
              title: 'Flexible Middle Column',
              explanation:
                'Modifier.weight(1f) in Compose mirrors .frame(maxWidth: .infinity) in SwiftUI and android:layout_width="0dp" (MATCH_CONSTRAINT) pinned between start/end anchors in ConstraintLayout.',
            },
            {
              id: 'layout-rtl-icon',
              iosLines: [18, 18],
              androidLines: [28, 28],
              title: 'RTL-Aware Directional Icons',
              explanation:
                'Icons.AutoMirrored.Filled.KeyboardArrowRight automatically flips in RTL locales—paired with Start/End constraints in XML.',
            },
          ],
        },
      },
      {
        id: 'fragments-viewlifecycleowner',
        heading: 'Fragments & the viewLifecycleOwner Memory-Leak Trap',
        paragraphs: [
          'In UIKit, a UIViewController and its root UIView share a straightforward lifecycle: once viewDidLoad() runs, the view stays attached to the controller until the controller deallocates. Android’s Fragment is the closest analogue to a child UIViewController—except for one notorious twist that trips up nearly every iOS engineer.',
          'A Fragment has TWO separate lifecycles: the Fragment object lifecycle (onCreate → onDestroy) and its View hierarchy lifecycle (onCreateView → onDestroyView). When Fragment A navigates to Fragment B on the back stack, Android destroys Fragment A’s entire View tree (calling onDestroyView) to save RAM while keeping the Fragment A instance alive in memory. When the user presses Back, Android calls onCreateView again on the SAME Fragment instance!',
          'This dual lifecycle causes two classic production bugs if you write Fragment code like a UIViewController: (1) Holding a non-null ViewBinding reference in a property leaks the entire destroyed View tree while the Fragment sits on the back stack—you MUST use a nullable _binding backing property and set _binding = null in onDestroyView(). (2) Collecting a Flow with lifecycleScope.launch (the Fragment’s scope) instead of viewLifecycleOwner.lifecycleScope.launch registers a brand-new collector every time the user returns from the back stack, leaking observers and crashing when updating a detached view!',
        ],
        bulletPoints: [
          {
            label: 'Always null _binding in onDestroyView()',
            detail:
              'Pattern: private var _binding: FragmentProfileBinding? = null; private val binding get() = _binding!!; and _binding = null in onDestroyView().',
          },
          {
            label: 'Always use viewLifecycleOwner for UI observation',
            detail:
              'Use viewLifecycleOwner.lifecycleScope.launch { viewLifecycleOwner.repeatOnLifecycle(STARTED) { ... } }—never `this` or Fragment’s `lifecycleScope`.',
          },
          {
            label: 'Zero-Arg Constructor Rule',
            detail:
              'Never add custom constructor parameters to a Fragment! Android recreates Fragments via reflection after process death; pass arguments via Bundle (Safe Args) or inject via Hilt + ViewModel.',
          },
        ],
        callout: {
          kind: 'gotcha',
          title: 'The #1 Fragment Bug for iOS Engineers',
          body: 'Using `lifecycleScope` or `liveData.observe(this)` inside a Fragment looks completely innocent if you come from UIViewController. Every back-stack round-trip stacks another duplicate observer on the same Fragment instance! Always use `viewLifecycleOwner` inside onViewCreated().',
        },
        comparison: {
          id: 'fragment-lifecycle-comparison',
          title: 'Lifecycle-Safe State Collection: Fragment Trap vs. Compose',
          caption:
            'Notice how Jetpack Compose eliminates the dual-lifecycle boilerplate completely while legacy Fragments require strict discipline.',
          ios: {
            swiftUI: {
              label: 'SwiftUI',
              filename: 'ProfileScreen.swift',
              code: `struct ProfileScreen: View {
    @State private var viewModel: ProfileViewModel

    var body: some View {
        Group {
            switch viewModel.uiState {
            case .loading:
                ProgressView()
            case .loaded(let profile):
                ProfileHeader(name: profile.name)
            }
        }
        // Automatically cancelled when the view disappears
        .task {
            await viewModel.observeProfile()
        }
    }
}`,
            },
            uiKit: {
              label: 'UIKit',
              filename: 'ProfileViewController.swift',
              code: `final class ProfileViewController: UIViewController {
    private let viewModel: ProfileViewModel
    private let nameLabel = UILabel()
    private var observeTask: Task<Void, Never>?

    override func viewWillAppear(_ animated: Bool) {
        super.viewWillAppear(animated)
        observeTask = Task { [weak self] in
            guard let self else { return }
            for await state in viewModel.stateStream {
                render(state)
            }
        }
    }

    override func viewWillDisappear(_ animated: Bool) {
        super.viewWillDisappear(animated)
        observeTask?.cancel()
    }
}`,
            },
          },
          android: {
            compose: {
              label: 'Jetpack Compose',
              filename: 'ProfileScreen.kt',
              code: `@Composable
fun ProfileRoute(viewModel: ProfileViewModel = hiltViewModel()) {
    // Automatically starts/stops with Lifecycle.State.STARTED —
    // zero _binding nulling or dual-lifecycle leaks!
    val state by viewModel.uiState.collectAsStateWithLifecycle()

    when (val s = state) {
        ProfileUiState.Loading -> CircularProgressIndicator()
        is ProfileUiState.Loaded -> ProfileHeader(name = s.profile.name)
    }
}`,
            },
            views: {
              label: 'Legacy Views (Fragment + ViewBinding)',
              filename: 'ProfileFragment.kt',
              code: `@AndroidEntryPoint
class ProfileFragment : Fragment(R.layout.fragment_profile) {
    private val viewModel: ProfileViewModel by viewModels()

    // Backing property cleared in onDestroyView to avoid View leaks
    private var _binding: FragmentProfileBinding? = null
    private val binding get() = _binding!!

    override fun onViewCreated(view: View, savedInstanceState: Bundle?) {
        super.onViewCreated(view, savedInstanceState)
        _binding = FragmentProfileBinding.bind(view)

        // MUST use viewLifecycleOwner, NOT this / lifecycleScope!
        viewLifecycleOwner.lifecycleScope.launch {
            viewLifecycleOwner.repeatOnLifecycle(Lifecycle.State.STARTED) {
                viewModel.uiState.collect { state -> render(state) }
            }
        }
    }

    override fun onDestroyView() {
        super.onDestroyView()
        _binding = null // Critical: release destroyed View hierarchy
    }
}`,
            },
          },
          annotations: [
            {
              id: 'frag-collect',
              iosLines: [13, 16],
              androidLines: [3, 5],
              title: 'Lifecycle-Aware Observation',
              explanation:
                'In Compose, collectAsStateWithLifecycle() automatically pauses collection in the background. Switch to the Legacy Views tab to see the mandatory viewLifecycleOwner + repeatOnLifecycle ceremony it replaces.',
            },
            {
              id: 'frag-render',
              iosLines: [5, 11],
              androidLines: [7, 10],
              title: 'Declarative Rendering Without Retained View References',
              explanation:
                'Compose holds no mutable ViewBinding fields to null out in onDestroyView()—eliminating the #1 source of Fragment memory leaks.',
            },
          ],
        },
      },
      {
        id: 'recyclerview-listadapter',
        heading: 'RecyclerView, ListAdapter & DiffUtil',
        paragraphs: [
          'In UIKit you choose between UITableView (vertical lists) and UICollectionView (grids/custom layouts), pairing modern lists with UICollectionViewDiffableDataSource. Android unifies both into RecyclerView: a single view-recycling container whose geometry is controlled by a pluggable LayoutManager (LinearLayoutManager, GridLayoutManager, StaggeredGridLayoutManager).',
          'Older Android codebases subclassed RecyclerView.Adapter directly and called notifyDataSetChanged() whenever data updated—which kills animations and forces full re-layout. Modern Views code extends ListAdapter<Item, ViewHolder>(DiffCallback), which runs DiffUtil.ItemCallback on a background executor thread whenever you call adapter.submitList(newList).',
          'Mapping DiffUtil to Swift is effortless: areItemsTheSame(old, new) checks stable identity (like Identifiable.id), while areContentsTheSame(old, new) checks value equality (like Equatable—free with Kotlin data class ==). Note one subtle gotcha: submitList() checks reference equality on the list itself, so mutating a MutableList in place and re-submitting it will silently no-op! Always submit a new immutable List snapshot.',
        ],
        bulletPoints: [
          {
            label: 'ViewHolder Pattern',
            detail:
              'Wraps an inflated ViewBinding (e.g., ItemFeedBinding) so child view references are cached once per recycled row, just like a UITableViewCell subclass.',
          },
          {
            label: 'areItemsTheSame vs. areContentsTheSame',
            detail:
              'areItemsTheSame compares primary keys (old.id == new.id); areContentsTheSame compares all displayed fields (old == new for data classes) to decide whether to rebind the row.',
          },
          {
            label: 'Migrating RecyclerView → LazyColumn',
            detail:
              'A 90-line ListAdapter + ViewHolder + DiffUtil + XML row collapses into a 10-line LazyColumn { items(list, key = { it.id }) { ... } } in Compose.',
          },
        ],
        callout: {
          kind: 'pro-tip',
          title: 'Never Mutate the List Passed to ListAdapter.submitList()',
          body: 'Because ListAdapter checks if (newList === currentList) return, mutating an ArrayList in place and calling submitList(list) causes zero UI updates. Expose immutable Kotlin List snapshots from your ViewModel StateFlow so every emission is a distinct list instance.',
        },
      },
      {
        id: 'compose-views-interop-playbook',
        heading: 'Compose ↔ Views Interop & Incremental Migration Playbook',
        paragraphs: [
          'Google’s own flagship apps (Play Store, Gmail, YouTube, Maps) migrated to Compose screen-by-screen and widget-by-widget rather than rewriting from scratch. Every iOS interop tool you know has a first-class Android counterpart.',
          'To embed Jetpack Compose inside a legacy XML layout or Fragment, drop in a ComposeView—your exact equivalent of UIHostingController. Crucially, whenever a ComposeView lives inside a Fragment, call setViewCompositionStrategy(ViewCompositionStrategy.DisposeOnViewTreeLifecycleDestroyed). Without this line, Compose ties its disposal to window detachment rather than onDestroyView(), leaking state across Fragment back-stack transitions.',
          'Going the other direction—embedding a legacy View (MapView, WebView, ExoPlayer PlayerView, or a complex custom View) inside Compose—uses AndroidView(factory = { ctx -> ... }, update = { view -> ... }, onRelease = { view -> ... }). This maps 1-to-1 to SwiftUI’s UIViewRepresentable (makeUIView, updateUIView, dismantleUIView). Best of all, both ComposeView and legacy XML Views inside the same Fragment can observe the exact same Hilt ViewModel and StateFlow during incremental leaf-to-root migrations!',
        ],
        bulletPoints: [
          {
            label: 'ComposeView (≈ UIHostingController)',
            detail:
              'Hosts a @Composable tree inside an XML layout or Fragment. Always configure DisposeOnViewTreeLifecycleDestroyed inside Fragments.',
          },
          {
            label: 'AndroidView (≈ UIViewRepresentable)',
            detail:
              'factory runs once to create the Android View; update runs on initial composition and every recomposition where read Compose state changes; onRelease cleans up resources when leaving the Composition.',
          },
          {
            label: 'Leaf-to-Root Migration Strategy',
            detail:
              'Step 1: Build new components/rows in ComposeView inside existing Fragments sharing the same ViewModel. Step 2: Convert full Fragment bodies to ComposeView. Step 3: Replace the Fragment shell with a Navigation Compose route.',
          },
        ],
        callout: {
          kind: 'migration',
          title: 'Share One ViewModel Across Legacy Views and Compose',
          body: 'You do not need duplicate ViewModels while migrating a screen incrementally. Keep your existing @HiltViewModel exposing StateFlow<UiState>: legacy XML sections collect it via repeatOnLifecycle(STARTED), and newly migrated ComposeView widgets collect the exact same StateFlow via collectAsStateWithLifecycle().',
        },
        comparison: {
          id: 'interop-bidirectional-comparison',
          title: 'Bidirectional Interop: ComposeView & AndroidView vs. SwiftUI ↔ UIKit',
          caption:
            'Wrapping a legacy View inside declarative UI, and embedding declarative UI inside a legacy ViewController/Fragment.',
          ios: {
            swiftUI: {
              label: 'SwiftUI (UIViewRepresentable)',
              filename: 'LegacyMapBridge.swift',
              code: `struct MapViewBridge: UIViewRepresentable {
    let latitude: Double
    let longitude: Double

    func makeUIView(context: Context) -> MKMapView {
        let map = MKMapView()
        map.showsUserLocation = true
        return map
    }

    func updateUIView(_ uiView: MKMapView, context: Context) {
        let coord = CLLocationCoordinate2D(
            latitude: latitude,
            longitude: longitude
        )
        uiView.setCenter(coord, animated: true)
    }

    static func dismantleUIView(_ uiView: MKMapView, coordinator: ()) {
        uiView.delegate = nil
    }
}`,
            },
            uiKit: {
              label: 'UIKit (UIHostingController)',
              filename: 'HybridViewController.swift',
              code: `final class HybridViewController: UIViewController {
    private let viewModel: FeedViewModel

    override func viewDidLoad() {
        super.viewDidLoad()
        let host = UIHostingController(
            rootView: BannerCardView(viewModel: viewModel)
        )
        addChild(host)
        view.addSubview(host.view)
        host.view.translatesAutoresizingMaskIntoConstraints = false
        NSLayoutConstraint.activate([
            host.view.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor),
            host.view.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            host.view.trailingAnchor.constraint(equalTo: view.trailingAnchor),
        ])
        host.didMove(toParent: self)
    }
}`,
            },
          },
          android: {
            compose: {
              label: 'Compose (AndroidView)',
              filename: 'LegacyMapBridge.kt',
              code: `@Composable
fun LegacyMapBridge(
    latitude: Double,
    longitude: Double,
    modifier: Modifier = Modifier,
) {
    AndroidView(
        modifier = modifier,
        factory = { context ->
            // Runs ONCE (equivalent to makeUIView)
            LegacyMapView(context).apply {
                isMyLocationEnabled = true
            }
        },
        update = { mapView ->
            // Runs on every recomposition when lat/lng change (updateUIView)
            mapView.moveCamera(latitude, longitude)
        },
        onRelease = { mapView ->
            // Runs when leaving Composition (dismantleUIView)
            mapView.onDestroy()
        },
    )
}`,
            },
            views: {
              label: 'Legacy Views (ComposeView in Fragment)',
              filename: 'HybridFragment.kt',
              code: `@AndroidEntryPoint
class HybridFragment : Fragment(R.layout.fragment_hybrid) {
    // Shared ViewModel between XML and Compose!
    private val viewModel: FeedViewModel by viewModels()

    override fun onViewCreated(view: View, savedInstanceState: Bundle?) {
        super.onViewCreated(view, savedInstanceState)
        val composeView = view.findViewById<ComposeView>(R.id.banner_compose_view)

        // CRITICAL in Fragments: dispose Composition in onDestroyView()
        composeView.setViewCompositionStrategy(
            ViewCompositionStrategy.DisposeOnViewTreeLifecycleDestroyed
        )
        composeView.setContent {
            AppTheme {
                val state by viewModel.uiState.collectAsStateWithLifecycle()
                BannerCard(state = state)
            }
        }
    }
}`,
            },
          },
          annotations: [
            {
              id: 'interop-factory',
              iosLines: [5, 9],
              androidLines: [9, 14],
              title: 'One-Time View Creation',
              explanation:
                'AndroidView’s factory lambda runs once to instantiate the legacy Android View—identical to UIViewRepresentable.makeUIView(context:).',
            },
            {
              id: 'interop-update',
              iosLines: [11, 17],
              androidLines: [15, 18],
              title: 'Reactive State Synchronization',
              explanation:
                'Whenever latitude or longitude changes, Compose re-invokes the update lambda to push new state into the legacy View (mirroring updateUIView).',
            },
            {
              id: 'interop-release',
              iosLines: [19, 21],
              androidLines: [19, 22],
              title: 'Explicit Cleanup on Disposal',
              explanation:
                'onRelease mirrors dismantleUIView so you can detach listeners, pause video players, or release map resources cleanly. Check the Legacy Views tab for the reverse direction (ComposeView inside a Fragment).',
            },
          ],
        },
      },
    ],
    checkIn: [
      {
        id: 'legacy-q1',
        prompt:
          'You open a legacy XML file using ConstraintLayout and see android:layout_width="0dp" on a TextView constrained to Start and End anchors. What does 0dp do?',
        options: [
          'It hides the TextView until its width is set programmatically.',
          'It means MATCH_CONSTRAINT—the TextView stretches to fill the space between its Start and End constraints.',
          'It means wrap_content with zero padding.',
          'It is a bug that collapses the TextView to zero pixels.',
        ],
        correctIndex: 1,
        explanation:
          'In ConstraintLayout, 0dp is the special constant MATCH_CONSTRAINT, analogous to pinning both leadingAnchor and trailingAnchor in iOS Auto Layout without a fixed width.',
      },
      {
        id: 'legacy-q2',
        prompt:
          'Why does observing a ViewModel’s StateFlow using `lifecycleScope.launch` (instead of `viewLifecycleOwner.lifecycleScope.launch`) inside a Fragment cause a memory leak and duplicate UI updates?',
        options: [
          'lifecycleScope runs on Dispatchers.IO instead of the main thread.',
          'When a Fragment is pushed onto the back stack, its View is destroyed (onDestroyView) while the Fragment instance stays alive—so returning from the back stack registers duplicate collectors while the old one keeps running.',
          'StateFlow is incompatible with Fragments unless converted to LiveData.',
          'lifecycleScope is cancelled immediately after onCreateView().',
        ],
        correctIndex: 1,
        explanation:
          'A Fragment outlives its View hierarchy on the back stack. Scoping collection to viewLifecycleOwner ensures the coroutine is cancelled in onDestroyView() and cleanly restarted if the view is recreated.',
      },
      {
        id: 'legacy-q3',
        prompt:
          'When embedding a ComposeView inside an Android Fragment, which line is critical to prevent Composition leaks across back-stack navigation?',
        options: [
          'composeView.setViewCompositionStrategy(ViewCompositionStrategy.DisposeOnViewTreeLifecycleDestroyed)',
          'composeView.setLayerType(View.LAYER_TYPE_HARDWARE, null)',
          'composeView.isSaveEnabled = false',
          'composeView.requestLayout()',
        ],
        correctIndex: 0,
        explanation:
          'DisposeOnViewTreeLifecycleDestroyed aligns Compose’s disposal with the Fragment’s View lifecycle (onDestroyView) rather than waiting for the Fragment or Activity to detach from the window.',
      },
      {
        id: 'legacy-q4',
        prompt:
          'A legacy RecyclerView uses ListAdapter<Article, ViewHolder>. Your code adds an item to a MutableList and calls adapter.submitList(mutableList), but the UI never updates. Why?',
        options: [
          'ListAdapter only works with Array, not List.',
          'You forgot to call notifyItemInserted() after submitList().',
          'submitList() short-circuits when passed the same list reference (newList === currentList); you must pass a new immutable list snapshot (e.g., list.toList()).',
          'DiffUtil only runs when items are removed, not added.',
        ],
        correctIndex: 2,
        explanation:
          'ListAdapter compares list references first for performance. Mutating a list in place and re-passing the same reference makes DiffUtil believe nothing changed.',
      },
    ],
  },

  // ============================================================================
  // MODULE 9: Testing, Tooling & Build Mental Model
  // ============================================================================
  {
    id: 'testing-tooling',
    number: 9,
    title: 'Testing, Tooling & Build Mental Model',
    shortTitle: 'Testing & Tooling',
    subtitle:
      'Android Studio diagnostics, Gradle/Bazel build mental models, deterministic Coroutine tests, and Compose semantics UI tests.',
    track: 'platform-architecture',
    estimatedMinutes: 24,
    iosAnalogueSummary:
      'Xcode + SwiftPM + XCTest/XCUITest → Android Studio + Gradle/Version Catalogs + runTest/Turbine + createComposeRule',
    keyTakeaways: [
      'Android Studio’s Layout Inspector includes live Recomposition & Skip Counts—your single best diagnostic tool for spotting accidental recomposition loops.',
      'Map Gradle mental models to SwiftPM/Xcode: settings.gradle.kts (Workspace), build.gradle.kts (Target), libs.versions.toml (Version Catalog), and Build Types × Flavors (Schemes/Configs).',
      'Keep business-logic and ViewModel tests in src/test/ (fast JVM execution in milliseconds); reserve src/androidTest/ for device/emulator instrumented tests.',
      'Use runTest + StandardTestDispatcher + MainDispatcherRule + Turbine (flow.test {}) for deterministic, zero-sleep Coroutine and StateFlow tests.',
      'Compose UI tests (createComposeRule) query the Semantics Tree via text, contentDescription, or Modifier.testTag—directly mirroring XCUITest and accessibilityIdentifier.',
    ],
    sections: [
      {
        id: 'android-studio-inspector-logcat',
        heading: 'Android Studio, Logcat & Recomposition Inspector',
        paragraphs: [
          'Moving from Xcode to Android Studio (built on IntelliJ IDEA) is usually a pleasant surprise once you learn the shortcuts. Refactoring (Cmd+Opt+M extract method, Shift+F6 rename, Opt+Enter quick-fix) is rock-solid, and @Preview annotations render interactive Compose UI directly beside your code—just like SwiftUI’s #Preview canvas, with built-in multi-preview presets like @PreviewLightDark and @PreviewFontScale.',
          'For visual debugging, Android Studio’s Layout Inspector is the counterpart to Xcode’s View Hierarchy Debugger—with one superpower Xcode doesn’t have: live Recomposition Counts and Skip Counts displayed beside every node in your Compose tree. As you scroll or tap in an emulator, green skip counts confirm Compose is skipping unchanged subtrees, while climbing red recomposition counts immediately pinpoint an unstable parameter or unhoisted state read.',
          'Logcat replaces Xcode’s Console with a structured filter bar (package:mine level:warn tag:FeedVM) that persists across app crashes and restarts. Pair it with the App Inspection tab to inspect live Room SQLite tables, DataStore keys, and WorkManager jobs in real time.',
        ],
        bulletPoints: [
          {
            label: 'Layout Inspector → Show Recomposition Counts',
            detail:
              'Displays (recompositions / skips) live on each Composable. If a row recomposes on every scroll tick with 0 skips, check for unstable List/lambda parameters (Module 4).',
          },
          {
            label: 'Logcat Structured Queries',
            detail:
              'Filter with package:mine, tag:, level:error, or -tag:noisyTag without regex gymnastics. Clickable stack traces jump directly to the offending line.',
          },
          {
            label: 'App Inspection (Database & Network)',
            detail:
              'Query live Room SQLite tables and edit rows on a running emulator without pulling .sqlite files off the device.',
          },
        ],
        callout: {
          kind: 'pro-tip',
          title: 'Use Live Edit & @Preview Before Full Rebuilds',
          body: 'Android Studio’s Live Edit pushes Compose UI tweaks to a running emulator in under a second without reinstalling the APK, and @Preview lets you iterate on edge states (Loading, Error, RTL, 200% font scale) without navigating through the app.',
        },
      },
      {
        id: 'gradle-bazel-build-model',
        heading: 'Build System Mental Model: Gradle & Bazel',
        paragraphs: [
          'Gradle intimidates many iOS engineers at first because build files are executable Kotlin scripts (build.gradle.kts) rather than Xcode’s GUI checkboxes. Once you map the files to Xcode/SwiftPM concepts, the structure is clean and logical: root settings.gradle.kts registers all modules (like .xcworkspace), each module’s build.gradle.kts configures its plugins and dependencies (like a SwiftPM target), and gradle/libs.versions.toml centralizes dependency versions in one Version Catalog.',
          'Xcode Build Configurations + Schemes map to Gradle’s Build Variant matrix: Build Types (debug, release) multiplied by Product Flavors (e.g., staging, prod) produce Build Variants like stagingDebug or prodRelease. Always invoke ./gradlew (the Gradle Wrapper checked into your repo) so your local machine and CI run the exact same Gradle version.',
          'At Google and other large monorepo orgs, you may also see Bazel (BUILD files with kt_android_library and android_binary) instead of—or alongside—Gradle. If you have used Bazel on iOS (swift_library, ios_application), the exact same hermetic build graph, remote caching, and explicit deps philosophy applies.',
        ],
        bulletPoints: [
          {
            label: 'gradle/libs.versions.toml',
            detail:
              'Central Version Catalog declaring [versions], [libraries], and [plugins], exposed as type-safe libs.* accessors across every build.gradle.kts.',
          },
          {
            label: 'Compose BOM (Bill of Materials)',
            detail:
              'implementation(platform(libs.compose.bom)) aligns versions of compose-ui, material3, animation, etc. automatically so you never hit mismatched Compose artifact versions.',
          },
          {
            label: 'Targeted CLI Tasks',
            detail:
              'Run ./gradlew :feature:feed:testDebugUnitTest instead of rebuilding :app; Gradle’s build cache skips unchanged modules automatically.',
          },
        ],
        callout: {
          kind: 'mental-model',
          title: 'Treat build.gradle.kts as a Programmable Package.swift',
          body: 'Don’t try to memorize Gradle internals on day one. 95% of your day-to-day build edits are adding a library to libs.versions.toml, wiring implementation(libs.foo) in a module’s build.gradle.kts, and running targeted ./gradlew :<module>:testDebugUnitTest commands.',
        },
        comparison: {
          id: 'gradle-spm-comparison',
          title: 'Dependency & Variant Configuration: SwiftPM vs. Gradle Version Catalogs',
          caption:
            'Centralizing library versions and configuring a feature module with test dependencies.',
          ios: {
            swiftUI: {
              label: 'SwiftPM (Package.swift)',
              filename: 'Package.swift',
              code: `// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "FeedFeature",
    platforms: [.iOS(.v17)],
    dependencies: [
        .package(url: "https://github.com/pointfreeco/swift-dependencies", from: "1.4.0"),
    ],
    targets: [
        .target(
            name: "FeedFeature",
            dependencies: [
                .product(name: "Dependencies", package: "swift-dependencies"),
            ]
        ),
        .testTarget(
            name: "FeedFeatureTests",
            dependencies: ["FeedFeature"]
        ),
    ]
)`,
            },
            uiKit: {
              label: 'Xcode Config (.xcconfig)',
              filename: 'Staging.xcconfig',
              code: `// Staging.xcconfig (mapped via Xcode Build Configurations / Schemes)
PRODUCT_BUNDLE_IDENTIFIER = com.example.app.staging
API_BASE_URL = https:/$()/staging.api.example.com
SWIFT_ACTIVE_COMPILATION_CONDITIONS = DEBUG STAGING`,
            },
          },
          android: {
            compose: {
              label: 'Gradle (libs.versions.toml + build.gradle.kts)',
              filename: 'feature/feed/build.gradle.kts',
              code: `// gradle/libs.versions.toml defines [versions], [libraries], [plugins]
plugins {
    alias(libs.plugins.android.library)
    alias(libs.plugins.kotlin.compose)
}

android {
    namespace = "com.example.feature.feed"
    compileSdk = 35
    buildFeatures { compose = true }
}

dependencies {
    // Compose BOM aligns all Compose library versions together
    implementation(platform(libs.androidx.compose.bom))
    implementation(libs.androidx.compose.material3)
    implementation(libs.androidx.lifecycle.runtime.compose)

    // Local JVM unit tests (src/test/)
    testImplementation(libs.junit)
    testImplementation(libs.kotlinx.coroutines.test)
    testImplementation(libs.turbine)

    // Instrumented / Compose UI tests (src/androidTest/)
    androidTestImplementation(libs.androidx.compose.ui.test.junit4)
    debugImplementation(libs.androidx.compose.ui.test.manifest)
}`,
            },
          },
          annotations: [
            {
              id: 'build-deps-bom',
              iosLines: [7, 9],
              androidLines: [14, 17],
              title: 'Version Catalog & Compose BOM',
              explanation:
                'libs.versions.toml centralizes versions across all modules, and platform(libs.androidx.compose.bom) ensures every Compose dependency resolves to a compatible release.',
            },
            {
              id: 'build-test-scopes',
              iosLines: [17, 20],
              androidLines: [19, 26],
              title: 'JVM Unit Tests vs. Instrumented UI Tests',
              explanation:
                'Gradle separates fast JVM test dependencies (testImplementation) from on-device/emulator test dependencies (androidTestImplementation).',
            },
          ],
        },
      },
      {
        id: 'testing-coroutines-flow',
        heading: 'Unit Testing Coroutines & StateFlow Deterministically',
        paragraphs: [
          'Every Android module has two test source sets: src/test/ (fast local JVM unit tests—no emulator required, runs in milliseconds) and src/androidTest/ (instrumented tests on an Android device/emulator). Keep 80%+ of your tests—ViewModels, Repositories, UseCases, and mappers—in src/test/ using fakes over mocks where practical.',
          'Testing suspend functions and Flows is a joy with kotlinx-coroutines-test. Wrapping a test in runTest { ... } installs a virtual TestScheduler clock: a 30-second delay(30_000) finishes in 0 milliseconds when you call advanceTimeBy(30_000) or advanceUntilIdle(). Because Android’s real Dispatchers.Main requires the Android Looper (which doesn’t exist on the host JVM), you register a tiny MainDispatcherRule that swaps Dispatchers.Main with a TestDispatcher before each test.',
          'For testing StateFlow emissions cleanly without manually launching background collection jobs, Android teams universally rely on Cash App’s Turbine library: viewModel.uiState.test { assertEquals(Loading, awaitItem()); ... }. Each awaitItem() suspends deterministically until the next emission arrives, failing fast with a clear timeout if nothing emits.',
        ],
        bulletPoints: [
          {
            label: 'runTest { ... } Virtual Time',
            detail:
              'Automatically skips coroutine delay() calls and catches leaked background coroutines at the end of a test.',
          },
          {
            label: 'StandardTestDispatcher vs. UnconfinedTestDispatcher',
            detail:
              'StandardTestDispatcher queues coroutines until advanceUntilIdle()/runCurrent() so you can assert intermediate Loading states; UnconfinedTestDispatcher runs eagerly.',
          },
          {
            label: 'Turbine (flow.test { awaitItem() })',
            detail:
              'Turns hot StateFlow/SharedFlow testing into sequential, readable assertions and automatically cancels collection when the block exits.',
          },
        ],
        callout: {
          kind: 'gotcha',
          title: 'Why StandardTestDispatcher Lets You Assert Loading States',
          body: 'With UnconfinedTestDispatcher, a ViewModel’s init coroutine may jump straight from Loading to Content before your test even checks the initial value. Using StandardTestDispatcher gives you frame-by-frame control: assert Loading first, then call advanceUntilIdle() and assert Content.',
        },
        comparison: {
          id: 'testing-coroutines-comparison',
          title: 'Async ViewModel Unit Testing: Swift Testing vs. runTest + Turbine',
          caption:
            'Testing StateFlow transitions deterministically on the JVM without flaky sleeps.',
          ios: {
            swiftUI: {
              label: 'Swift Testing (@Test)',
              filename: 'FeedViewModelTests.swift',
              code: `import Testing

@MainActor
struct FeedViewModelTests {
    @Test func emitsContentWhenRepositoryYieldsItems() async {
        let fakeRepo = FakeFeedRepository()
        let vm = FeedViewModel(repository: fakeRepo)
        #expect(vm.uiState == .loading)

        let task = Task { await vm.observeFeed() }
        fakeRepo.send([FeedItem(id: "1", title: "Compose 101")])
        await Task.yield()

        #expect(vm.uiState == .content(
            items: [FeedItem(id: "1", title: "Compose 101")],
            errorBanner: nil
        ))
        task.cancel()
    }
}`,
            },
            uiKit: {
              label: 'XCTest (Combine)',
              filename: 'FeedViewModelXCTests.swift',
              code: `final class FeedViewModelXCTests: XCTestCase {
    func testEmitsContentFromPublisher() {
        let fakeRepo = FakeFeedRepository()
        let vm = FeedViewModel(repository: fakeRepo)
        let exp = expectation(description: "Receives content")
        var states: [FeedUiState] = []

        let sub = vm.uiState.sink { state in
            states.append(state)
            if case .content = state { exp.fulfill() }
        }

        fakeRepo.subject.send([FeedItem(id: "1", title: "Compose 101")])
        wait(for: [exp], timeout: 1.0)
        XCTAssertEqual(states.first, .loading)
        sub.cancel()
    }
}`,
            },
          },
          android: {
            compose: {
              label: 'Kotlin (runTest + MainDispatcherRule + Turbine)',
              filename: 'FeedViewModelTest.kt',
              code: `class FeedViewModelTest {
    @get:Rule
    val mainDispatcherRule = MainDispatcherRule()

    @Test
    fun emitsLoadingThenContentWhenRepoUpdates() = runTest {
        val fakeRepo = FakeFeedRepository()
        val viewModel = FeedViewModel(repository = fakeRepo)

        viewModel.uiState.test {
            // 1. Initial Loading state
            assertEquals(FeedUiState.Loading, awaitItem())

            // 2. Push items into fake repository Flow
            val items = listOf(FeedItem(id = "1", title = "Compose 101"))
            fakeRepo.emit(items)

            // 3. Assert deterministic Content emission
            assertEquals(
                FeedUiState.Content(items = items),
                awaitItem(),
            )
            cancelAndIgnoreRemainingEvents()
        }
    }
}`,
            },
          },
          annotations: [
            {
              id: 'test-main-rule',
              iosLines: [3, 4],
              androidLines: [2, 3],
              title: 'Main Thread Test Isolation',
              explanation:
                'MainDispatcherRule replaces Dispatchers.Main with a TestDispatcher on the host JVM, just as @MainActor isolates Swift Testing view model tests.',
            },
            {
              id: 'test-turbine',
              iosLines: [10, 18],
              androidLines: [10, 24],
              title: 'Deterministic Stream Assertions with Turbine',
              explanation:
                'viewModel.uiState.test { awaitItem() } avoids fragile Task.yield() or XCTestExpectation timeouts and automatically tears down the collector.',
            },
          ],
        },
      },
      {
        id: 'testing-compose-ui',
        heading: 'Compose UI Testing & the Semantics Tree',
        paragraphs: [
          'If you’ve written XCUITests on iOS, you know two pain points: launching the entire app binary just to test one screen, and hunting for elements via accessibilityIdentifier. Jetpack Compose UI testing solves the first pain point completely: createComposeRule() lets you mount a single @Composable in isolation, pass fake state directly, and assert both visual semantics and callback invocations.',
          'Just like XCUITest queries iOS’s accessibility tree, Compose UI tests query the Semantics Tree—the parallel tree of accessibility labels, roles, states, and test tags that also powers Android’s TalkBack screen reader. Prefer querying user-visible semantics first (onNodeWithText("Bookmark"), onNodeWithContentDescription("Close")) so your tests simultaneously verify accessibility! When a node has no unique visible label, attach Modifier.testTag("bookmark_button")—the exact counterpart to SwiftUI/UIKit’s accessibilityIdentifier.',
          'Even better: when paired with Robolectric, Compose UI tests can run directly inside src/test/ on the host JVM—giving you fast, CI-friendly UI tests without booting an Android emulator. For legacy XML screens, you’ll still encounter Espresso (onView(withId(R.id.btn)).perform(click())), and Compose’s createAndroidComposeRule<MainActivity>() seamlessly bridges Espresso and Compose assertions on hybrid screens.',
        ],
        bulletPoints: [
          {
            label: 'createComposeRule() (Isolated Component Tests)',
            detail:
              'Mounts any stateless @Composable with rule.setContent { ... }—no Activity launch, no network mocks, instant feedback.',
          },
          {
            label: 'Modifier.testTag("...") ≈ .accessibilityIdentifier("...")',
            detail:
              'Use as a fallback when user-visible text or contentDescription isn’t unique; query with composeTestRule.onNodeWithTag("...").',
          },
          {
            label: 'Auto-Synchronization',
            detail:
              'Compose test assertions automatically wait for pending recompositions and animations to settle—no manual sleep() hacks.',
          },
        ],
        comparison: {
          id: 'compose-ui-test-comparison',
          title: 'UI Testing: XCUITest vs. Compose Semantics Rule & Legacy Espresso',
          caption:
            'Querying accessible UI nodes, simulating clicks, and asserting state changes.',
          ios: {
            swiftUI: {
              label: 'SwiftUI + XCUITest',
              filename: 'FeedScreenUITests.swift',
              code: `// In SwiftUI view:
// Button("Bookmark") { onBookmark() }
//     .accessibilityIdentifier("bookmark_btn")

final class FeedScreenUITests: XCTestCase {
    func testBookmarkButtonTriggersAction() {
        let app = XCUIApplication()
        app.launchArguments = ["--uitesting-mock-feed"]
        app.launch()

        let title = app.staticTexts["Compose 101"]
        XCTAssertTrue(title.waitForExistence(timeout: 2))

        let bookmarkBtn = app.buttons["bookmark_btn"]
        XCTAssertTrue(bookmarkBtn.isEnabled)
        bookmarkBtn.tap()

        XCTAssertTrue(app.staticTexts["Saved"].exists)
    }
}`,
            },
            uiKit: {
              label: 'UIKit (accessibilityIdentifier)',
              filename: 'FeedCell.swift',
              code: `// In UIKit view setup:
bookmarkButton.accessibilityIdentifier = "bookmark_btn"
bookmarkButton.accessibilityLabel = "Bookmark article"

// Queried identically in XCUITest:
let button = app.buttons["bookmark_btn"]
button.tap()`,
            },
          },
          android: {
            compose: {
              label: 'Jetpack Compose (createComposeRule)',
              filename: 'FeedScreenTest.kt',
              code: `class FeedScreenTest {
    @get:Rule
    val composeRule = createComposeRule()

    @Test
    fun tappingBookmarkInvokesCallback() {
        var bookmarkedId: String? = null
        val state = FeedUiState.Content(
            items = listOf(FeedItem(id = "42", title = "Compose 101")),
        )

        composeRule.setContent {
            FeedScreen(
                state = state,
                onToggleBookmark = { bookmarkedId = it },
            )
        }

        composeRule.onNodeWithText("Compose 101").assertIsDisplayed()
        composeRule.onNodeWithTag("bookmark_btn_42")
            .assertIsEnabled()
            .performClick()

        assertEquals("42", bookmarkedId)
    }
}`,
            },
            views: {
              label: 'Legacy Views (Espresso)',
              filename: 'FeedFragmentEspressoTest.kt',
              code: `// Legacy XML UI testing uses Espresso ViewMatchers by R.id
@Test
fun clickingBookmarkUpdatesLabel() {
    onView(withText("Compose 101"))
        .check(matches(isDisplayed()))

    onView(withId(R.id.bookmark_button))
        .check(matches(isEnabled()))
        .perform(click())

    onView(withText("Saved"))
        .check(matches(isDisplayed()))
}`,
            },
          },
          annotations: [
            {
              id: 'uitest-isolation',
              iosLines: [7, 9],
              androidLines: [12, 17],
              title: 'Isolated Composable Mounting vs. Full App Launch',
              explanation:
                'Instead of launching the entire app with launchArguments like XCUITest, composeRule.setContent mounts FeedScreen directly with fake state and captures callback lambdas.',
            },
            {
              id: 'uitest-semantics',
              iosLines: [11, 16],
              androidLines: [19, 22],
              title: 'Semantics Tree Queries',
              explanation:
                'onNodeWithText and onNodeWithTag query Compose’s Semantics Tree—directly paralleling app.staticTexts and app.buttons[accessibilityIdentifier] in XCUITest.',
            },
          ],
        },
      },
    ],
    checkIn: [
      {
        id: 'test-q1',
        prompt:
          'You suspect a Composable list row is recomposing unnecessarily during scrolling. Which Android Studio tool gives you the fastest proof?',
        options: [
          'Logcat filtered by level:verbose',
          'Layout Inspector with "Show Recomposition Counts" enabled',
          'Gradle Build Analyzer',
          'APK Analyzer',
        ],
        correctIndex: 1,
        explanation:
          'Layout Inspector overlays live recomposition and skip counts next to every Composable node in real time, immediately exposing unstable parameters or state reads.',
      },
      {
        id: 'test-q2',
        prompt:
          'In a Kotlin Coroutines unit test under src/test/, why do you typically install a MainDispatcherRule before testing a ViewModel?',
        options: [
          'Because viewModelScope defaults to Dispatchers.Main, and Android’s real Main Looper does not exist on the local JVM.',
          'Because Kotlin cannot run suspend functions without JUnit 5.',
          'Because MainDispatcherRule mocks Retrofit HTTP requests automatically.',
          'Because Dispatchers.IO crashes on macOS and Linux.',
        ],
        correctIndex: 0,
        explanation:
          'Local JVM unit tests don’t boot Android’s Looper. MainDispatcherRule swaps Dispatchers.Main with a TestDispatcher (via Dispatchers.setMain) so viewModelScope executes deterministically.',
      },
      {
        id: 'test-q3',
        prompt:
          'What is the Jetpack Compose equivalent of setting .accessibilityIdentifier("submit_btn") in SwiftUI/UIKit for UI tests?',
        options: [
          'android:id="@+id/submit_btn"',
          'Modifier.testTag("submit_btn") queried via onNodeWithTag("submit_btn")',
          'Modifier.clickable(tag = "submit_btn")',
          'CompositionLocalProvider(LocalTestId provides "submit_btn")',
        ],
        correctIndex: 1,
        explanation:
          'Modifier.testTag writes a test tag into the Semantics Tree, which Compose UI tests query via composeTestRule.onNodeWithTag(...).',
      },
      {
        id: 'test-q4',
        prompt:
          'Which Gradle file plays the closest role to SwiftPM’s centralized dependency version list, providing type-safe libs.* accessors across all modules?',
        options: [
          'AndroidManifest.xml',
          'gradle/libs.versions.toml',
          'local.properties',
          'proguard-rules.pro',
        ],
        correctIndex: 1,
        explanation:
          'gradle/libs.versions.toml is Gradle’s Version Catalog, centralizing dependency and plugin versions with type-safe accessors across multi-module projects.',
      },
    ],
  },
];
