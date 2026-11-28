---
name: MaterialDesign3
description: Design clean, accessible, responsive apps using Material Design 3 principles and platform-appropriate components. Use for UI planning, visual design, and implementation guidance across Android, web, and other app platforms.
---

# MaterialDesign3

## Purpose

Help create polished, readable, accessible, and adaptive app interfaces using Material Design 3 (Material You) as the design foundation. Apply the system to the product's platform and existing codebase rather than forcing every platform to use Android components or APIs.

This skill covers visual direction, layout decisions, reusable components, interaction states, responsive behavior, and implementation guidance. For a native Android app, use the Android Material 3 component library and platform conventions. For web or another platform, translate the same design roles and behavior into that platform's native components and accessibility model.

## Source and attribution

**Source-derived guidance:** The user-provided `mobile-android-design` text supplied the Material 3 concepts, Compose examples, component choices, theming patterns, adaptive layout intent, and Android implementation practices. Those ideas are retained and reorganized below.

**Practical additions:** The cross-platform workflow, visual-quality rules, content-first responsive guidance, implementation decision process, and review checklist are additions to make the material useful for apps beyond Jetpack Compose. Treat these as implementation guidance, not as claims about the unavailable GitHub skill.

**Attribution:** User-provided pasted text titled `mobile-android-design` (attributed in the prior conversation to `lev-os/agents`). The requested pinned GitHub revision could not be retrieved for verification. Reference URL: https://github.com/lev-os/agents/tree/5daf5c06df54fc8a322120b0c26e8141d3b99f2e/skills-db/thinking/patterns/material-design

For current Android adaptive APIs, consult Google's [Use window size classes](https://developer.android.com/develop/adaptive-apps/guides/use-window-size-classes), [Adaptive do's and don'ts](https://developer.android.com/develop/adaptive-apps/guides/adaptive-dos-and-donts), and [Canonical layouts](https://developer.android.com/develop/adaptive-apps/guides/canonical-layouts). API names and library behavior can change; check official documentation and the project's dependency versions before coding.

## When to use

- Designing a new product UI or refreshing an existing app with a coherent Material 3 visual language.
- Building Android screens with Jetpack Compose and Material 3 components.
- Making screens adapt to phones, tablets, foldables, desktop windows, and resizable app windows.
- Defining color roles, type styles, shapes, component states, navigation, and interaction patterns.
- Improving accessibility, readability, touch interaction, and visual consistency.
- Translating Material 3 principles to a web or cross-platform app while respecting its native conventions.

## Working principles

1. **Start with the user task.** Identify the screen's main job, key information, and primary action before choosing components.
2. **Use roles, not isolated colors.** Define semantic theme roles such as primary, surface, on-surface, error, and outline; avoid scattering raw color values through screens.
3. **Prefer familiar, purposeful components.** Use buttons, cards, navigation, fields, dialogs, sheets, menus, lists, and progress indicators for the jobs they communicate clearly.
4. **Adapt the layout to available space.** Recompose content and navigation as room changes; do not merely stretch a phone screen across a tablet.
5. **Make state visible.** Provide clear selected, focused, pressed, disabled, loading, success, and error states when relevant.
6. **Build accessibility into the structure.** Preserve readable contrast, labels, focus order, screen-reader names, scalable text, and usable target sizes.
7. **Follow the project before inventing.** Inspect its current framework, design tokens, components, and conventions. Reuse and extend them where they fit.

## Design workflow

### 1. Inspect the project and define scope

- Determine the platform, framework, existing design system, navigation model, and target screens.
- Identify the user goal and content priority for each screen.
- Check localization, text expansion, dark mode, accessibility settings, and required states.
- Confirm whether the task asks for a design concept, a production implementation, or both.

### 2. Set the visual foundation

- Choose a brand seed color and derive a complete, role-based light and dark scheme. Do not assume a seed color alone guarantees accessible combinations.
- On Android 12 and newer, consider dynamic color when it fits the product; retain a tested fallback scheme for earlier versions. Make brand and state colors remain distinguishable.
- Use theme roles in components. Typical roles include `primary` / `onPrimary`, `secondary`, `tertiary`, `surface` / `onSurface`, `surfaceVariant`, `outline`, and error roles.
- Use a consistent type scale for display, headline, title, body, and label roles. Reserve display styles for rare, high-priority content. Let text wrap and scale instead of clipping or shrinking it to fit.
- Choose a restrained shape scale. Use shape to communicate grouping and affordance; do not round every element heavily by default.
- Establish spacing and content-width rules appropriate to the platform. Treat any numeric values as project tokens to validate, not universal Material requirements.

### 3. Structure content before decorating

- Give each screen one clear heading and a natural reading order.
- Group related information, keep labels close to values, and make the primary action easy to find.
- Use lists for repeated rows, grids for parallel items, and cards only when grouping or independent interaction benefits from the container.
- Avoid excessive nested cards, decorative containers, and dividers that make every element compete.
- Use imagery, charts, and illustrations only when they help users understand the product or task.

### 4. Choose components by purpose

- **Buttons:** Use a filled button for the primary action; tonal or outlined buttons for secondary actions; text buttons for low-emphasis actions. Avoid multiple equally prominent actions in one group.
- **FAB:** Use when one frequent, context-relevant creation action deserves persistent prominence. Do not add a FAB just to fill a layout.
- **Cards:** Use clickable cards only when the whole area is a meaningful action; provide clear affordance and accessible semantics. Avoid wrapping every content section in a card.
- **Navigation:** Use bottom navigation for a small set of top-level destinations on compact windows; use a navigation rail or drawer when more room or destinations call for it. Preserve the same destinations and hierarchy as the layout adapts.
- **Fields:** Provide persistent labels, clear input purpose, validation feedback, and suitable keyboard/input types. Do not rely on placeholder text as the only label.
- **Chips, tabs, and filters:** Use for compact choices or categories; make the selected state obvious and expose it semantically.
- **Dialogs and sheets:** Use for focused decisions or contextual tasks. Keep the user oriented, provide a clear close/cancel path, and avoid hiding essential information behind repeated modal steps.
- **Lists and grids:** Use lazy or virtualized implementations for long data sets. Keep row heights, alignment, and separators consistent with the content.

## Responsive and adaptive layouts

Treat the size of the app window or viewport as the input to layout decisions, not the marketing label of the device. A tablet may run in a narrow split window, and a phone may change orientation or fold.

### Layout behavior

- **Compact:** Use a focused single-column flow, compact navigation, and vertically stacked supporting content. Keep essential actions reachable and allow scrolling.
- **Medium:** Increase breathing room, use a navigation rail where suitable, and consider a two-pane or adaptive grid when it helps comparison or browsing.
- **Expanded and wider:** Use additional panes, persistent navigation, wider grids, or a list-detail layout when the information benefits. Constrain long text to comfortable reading widths.
- **Short height:** Reduce nonessential vertical chrome, allow content to scroll, and avoid assuming that a wide window also has room for multiple tall panes.
- **Foldables and resizable windows:** Re-evaluate layout as the app window changes. Avoid controls or content spanning a hinge or awkward occlusion area when device posture information is available.

Use breakpoints as layout decision points, not as device detection. On Android, Google's current guidance defines compact, medium, and expanded width classes and supports larger classes; consult the current docs and library API before selecting implementation details. On the web, choose breakpoints from content pressure and available viewport, not a fixed device list.

### Common adaptive patterns

- **List-detail:** Show a list alone on narrow windows; show list and selected detail together when there is room. Preserve selection and back behavior across transitions.
- **Supporting pane:** Place secondary context below or in a sheet when narrow; show it beside the main content when it helps and space permits.
- **Navigation:** Transition between bottom bar, rail, and drawer based on available space and destination count, while keeping labels and selection clear.
- **Grid:** Use a flexible column count with a sensible minimum item width; do not force tiny cards into every extra pixel.
- **Forms:** Keep labels and fields readable; move from one column to multiple columns only when field relationships remain clear.

## Android and Jetpack Compose guidance

For native Android work, use Material 3 Compose components and `MaterialTheme` roles as the baseline. Verify imports and APIs against the project's Compose and Material 3 versions; the examples below are patterns, not a guarantee that every symbol or API is current in every project.

### Layout primitives

- Use `Column`, `Row`, and `Box` to express simple composition; apply explicit spacing and alignment.
- Use `LazyColumn`, `LazyRow`, and lazy grids for long or large collections.
- Keep composables focused and reusable. Hoist state when a parent or other component needs to control it; use saveable state only when it should survive recreation.
- Apply scaffold insets and system bars deliberately. Keep interactive controls clear of system gesture areas and the on-screen keyboard.

```kotlin
@Composable
fun SummarySection(
    title: String,
    detail: String,
    modifier: Modifier = Modifier
) {
    Column(
        modifier = modifier.padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp)
    ) {
        Text(title, style = MaterialTheme.typography.titleLarge)
        Text(
            detail,
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant
        )
    }
}
```

### Theme and dynamic color

- Read color and typography roles from `MaterialTheme`; avoid hard-coded colors inside reusable components.
- Provide light and dark schemes and check every important foreground/background pairing.
- Use Android dynamic color as an optional Android capability where it suits the brand and task, with a deliberate fallback scheme.
- Keep semantic status meaning consistent and pair color with text or an icon.

```kotlin
@Composable
fun AppTheme(
    darkTheme: Boolean,
    dynamicColor: Boolean,
    content: @Composable () -> Unit
) {
    val context = LocalContext.current
    val colors = when {
        dynamicColor && Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && darkTheme ->
            dynamicDarkColorScheme(context)
        dynamicColor && Build.VERSION.SDK_INT >= Build.VERSION_CODES.S ->
            dynamicLightColorScheme(context)
        darkTheme -> DarkColorScheme
        else -> LightColorScheme
    }

    MaterialTheme(
        colorScheme = colors,
        typography = AppTypography,
        content = content
    )
}
```

### Navigation and adaptive APIs

- For straightforward apps, use the Navigation Compose library and model destinations explicitly.
- Preserve state intentionally when switching top-level destinations; avoid duplicate copies of the same destination on the back stack.
- Consider the Material 3 Adaptive library's current navigation and pane scaffolds when they fit the use case. Prefer maintained platform components over a hand-built imitation.
- Compute layout from current window size. Do not branch on `isTablet` or physical screen dimensions.
- Handle deep links, system back, restoration, and selection consistently.

### Compose lists and interaction

- Prefer stable keys for dynamic lazy-list items.
- Use `contentDescription` for informative images and icons; use `null` for decorative icons that add no information beyond adjacent text.
- Ensure icon-only controls have an accessible name and adequate interactive bounds.
- Keep expensive work out of frequently recomposed UI; use effects only for lifecycle-aware side effects, not as a substitute for state modeling.
- Provide previews for representative light/dark and compact/expanded states when the project supports them.

## Accessibility and interaction quality

- Check text and essential graphic contrast in both light and dark themes. Do not depend on color alone to distinguish status, selection, or errors.
- Use platform-recommended touch target sizes; Android guidance commonly uses at least 48 dp interactive targets. Keep visible icons distinct from the full interactive hit area.
- Support screen readers with meaningful names, roles, state, and logical reading order. Avoid announcing decorative repetition.
- Ensure keyboard navigation and visible focus where keyboards or assistive input are available.
- Respect system text scaling, display size, reduced motion, and contrast settings where the platform exposes them.
- Communicate validation near the relevant field and provide actionable error text. Preserve entered content after an error whenever possible.
- Use motion for feedback or continuity, keep it brief and purposeful, and honor reduced-motion preferences.
- Test with long translations, large text, empty content, loading, errors, and narrow windows.

## Common pitfalls

- Applying Android Compose snippets to a web or non-Android project without translating APIs and platform behavior.
- Treating Material 3 as a collection of rounded cards, purple accents, and floating buttons rather than a role-based system.
- Hard-coding one palette, typography, or component size throughout the UI.
- Enabling dynamic color without checking brand meaning, contrast, and fallback behavior.
- Using a device-type check instead of the actual available window size.
- Stretching narrow layouts across a desktop canvas and leaving long lines or oversized empty areas.
- Packing a wide screen with multiple panes when the task does not benefit from them.
- Hiding field labels in placeholders or using unlabeled icon-only actions.
- Using shadows, animation, gradients, or containers as decoration without a hierarchy or interaction purpose.
- Assuming state survives rotation, resizing, navigation, or process recreation without modeling it.
- Copying code examples without checking framework and library versions.

## Completion checklist

- [ ] The screen's primary task, hierarchy, and action are clear.
- [ ] Existing project conventions and components were inspected and reused where suitable.
- [ ] Theme roles cover light/dark and any dynamic-color fallback needed by the product.
- [ ] Content reflows meaningfully across compact, medium, and expanded available space.
- [ ] Navigation, back behavior, selection, and state restoration remain understandable.
- [ ] Components include the states required for the task: selected, focused, disabled, loading, success, and error.
- [ ] Text scales and wraps; labels, focus, semantics, target size, and contrast are usable.
- [ ] Empty, loading, error, long-content, and keyboard-visible states are handled where relevant.
- [ ] The implementation uses platform-appropriate Material components and current APIs.
- [ ] The rendered result has been reviewed at representative narrow and wide sizes, in light and dark themes.

## Practical references

- Android adaptive app guidance: https://developer.android.com/develop/adaptive-apps/guides/use-window-size-classes
- Adaptive do's and don'ts: https://developer.android.com/develop/adaptive-apps/guides/adaptive-dos-and-donts
- Canonical layouts: https://developer.android.com/develop/adaptive-apps/guides/canonical-layouts
- Material 3 overview: https://m3.material.io/
- Source revision requested by the user: https://github.com/lev-os/agents/tree/5daf5c06df54fc8a322120b0c26e8141d3b99f2e/skills-db/thinking/patterns/material-design
