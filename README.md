# iOS → Android Bridge

An interactive learning handbook and side-by-side Rosetta Stone designed for iOS engineers (proficient in both **SwiftUI** and **UIKit**) ramping up on modern Android (**Kotlin 2.x**, **Jetpack Compose**, and practical **Legacy Views & Interop** migration).

**Live Site:** https://ps150v6.github.io/ios-to-android/

## What's Inside

- **9 Progressive Modules**
  1. *Kotlin for Swift Engineers* — value vs. reference semantics, `data class`, `sealed interface`, scope functions, receiver lambdas, ART GC vs. ARC
  2. *Lifecycle, Config Changes & Process Death* — Activity recreation on rotation, `ViewModel` vs. `SavedStateHandle` & `rememberSaveable`
  3. *Jetpack Compose Fundamentals* — `@Composable` vs. `View`, layout primitives, outside-in `Modifier` order, `LazyColumn`, Material 3
  4. *State Management & Recomposition* — state hoisting, UDF, `StateFlow`, Compose stability & Strong Skipping, side-effect APIs
  5. *Concurrency: Coroutines & Flow* — `suspend`, Dispatchers, structured concurrency, cold `Flow` vs. hot `StateFlow`/`SharedFlow`, `collectAsStateWithLifecycle`
  6. *Navigation, Back Stack & Deep Links* — type-safe Navigation Compose routes, System/Predictive Back, App Links & `Intent`s
  7. *Architecture & Dependency Injection (Hilt/Dagger)* — UDF/MVI layers, Dagger/Hilt scopes & bindings, multi-module architecture
  8. *Legacy Views & Incremental Compose Migration* — XML, `ConstraintLayout`, `Fragment` `viewLifecycleOwner`, `RecyclerView` + `DiffUtil`, `ComposeView` & `AndroidView` interop
  9. *Testing, Tooling & Build Mental Model* — Android Studio, Gradle & Version Catalogs, `runTest`/Turbine, Compose Semantics UI testing
- **56-Entry Searchable Rosetta Stone (`⌘K`)** mapping **SwiftUI + UIKit** concepts directly to **Jetpack Compose + Legacy Views**, with gotchas and side-by-side Swift/Kotlin snippets
- **4 Interactive Visual Playgrounds**
  - Lifecycle & Process Death Simulator
  - Layout & Modifier Order Sandbox
  - Recomposition vs. SwiftUI Invalidation Visualizer
  - Coroutines Structured Concurrency Tree
- **Local Progress Persistence** — completed modules, bookmarked Rosetta Stone entries, check-in scores, and light/dark theme saved in `localStorage` with 1-click JSON export/import

## Local Development

```bash
npm install
npm run dev
```

To build for production:

```bash
npm run build
```
