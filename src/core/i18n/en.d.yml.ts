// Generated from en.yml by `npm run generate:messages`; do not edit.
declare const messages: {
  readonly app: {
    readonly name: "fintrace"
    readonly pageTitle: "{{page}} · fintrace"
    readonly copyright: "© {{years}} fintrace"
    readonly allRightsReserved: "© {{years}} fintrace. All rights reserved."
    readonly versionShort: "v{{version}}"
    readonly version: "Version {{version}}"
    readonly versionBuild: "Version {{version}} (build {{build}})"
    readonly devVersion: "dev"
    readonly synced: "Synced {{ago}}"
    readonly syncedNow: "Synced just now"
    readonly about: "About fintrace"
  }
  readonly common: {
    readonly loading: "Loading…"
    readonly tryAgain: "Try again"
    readonly reload: "Reload"
    readonly cancel: "Cancel"
    readonly close: "Close"
    readonly save: "Save"
    readonly saving: "Saving…"
    readonly saved: "Saved."
    readonly current: "Current"
    readonly name: "Name"
    readonly defaultCurrency: "Default currency"
    readonly comingSoon: "Coming soon"
  }
  readonly errors: {
    readonly signingIn: "Signing in…"
    readonly loadWorkspaces: "Could not load workspaces."
    readonly loadAccounts: "Could not load accounts."
    readonly loadTotals: "Could not load the totals."
    readonly loadSeries: "Could not load the charts."
    readonly loadFeed: "Could not load the operations."
    readonly loadCategories: "Could not load categories."
    readonly changedElsewhere: "This changed in another tab or device. Reload to get the latest, then try again."
    readonly forbidden: "You do not have access to do this."
    readonly challenged: "The connection's security check has expired. Reload the page to pass it again."
    readonly serverAnswered: "The server could not do this (error {{status}}). Try again in a moment."
    readonly network: "Could not reach the server. Check your connection and try again."
    readonly unexpected: "Something went wrong. Try again."
    readonly reference: "Reference: <code>{{traceId}}</code>"
    readonly code: {
      readonly WORKSPACE_READ_ONLY: "This workspace cannot be changed now: it is archived, or an import into it is running."
      readonly ACCOUNT_ARCHIVED: "This account is archived, so nothing new can be recorded on it. Restore it first."
      readonly CATEGORY_ARCHIVED: "This category is archived: nothing can be filed under it, nor restored below it."
    }
  }
  readonly shell: {
    readonly workspaces: "Workspaces"
    readonly workspaceSections: "Workspace sections"
    readonly workspaceSettings: "Workspace settings"
    readonly chooseWorkspace: "Choose a workspace"
    readonly myWorkspaces: "My workspaces"
    readonly createWorkspace: "Create workspace"
    readonly allWorkspaces: "All workspaces"
    readonly manageWorkspaces: "Manage workspaces"
  }
  readonly sections: {
    readonly overview: "Overview"
    readonly accounts: "Accounts"
    readonly categories: "Categories"
    readonly operations: "Operations"
    readonly statistics: "Statistics"
  }
  readonly account: {
    readonly account: "Account"
    readonly settings: "Account settings"
    readonly signedInAs: "Signed in as {{name}}"
    readonly preferences: "Preferences"
    readonly signOut: "Sign out"
  }
  readonly workspaceStatus: {
    readonly NEW: "New"
    readonly IMPORTING: "Importing"
    readonly ACTIVE: "Active"
    readonly ARCHIVED: "Archived"
    readonly DELETED: "Deleted"
  }
  readonly systemCategory: {
    readonly INCOME_ROOT: "Income"
    readonly INCOME_OTHERS: "Others"
    readonly EXPENSE_ROOT: "Expense"
    readonly EXPENSE_OTHERS: "Others"
  }
  readonly workspaceSummary: "{{currency}} · {{status}}"
  readonly currency: {
    readonly placeholder: "Currency"
    readonly search: "Search currencies"
    readonly searchPlaceholder: "Search by name or code"
    readonly list: "Currencies"
    readonly none: "No currency matches."
  }
  readonly totals: {
    readonly label: "Totals"
    readonly balance: "Total balance"
    readonly income: "Income"
    readonly expenses: "Expenses"
    readonly month: "This month"
    readonly monthOfYear: "{{month}}, {{year}}"
    readonly incomeByCategory: "Income by category"
    readonly expensesByCategory: "Expenses by category"
    readonly other: "Other"
    readonly noIncome: "No income this month"
    readonly noExpenses: "No expenses this month"
    readonly allCategories: "See all categories →"
    readonly ratesAsOf: "Rates as of {{date}}"
    readonly notIncluded: "{{currencies}} not included: no rate"
    readonly conversionUnavailable: "Conversion unavailable · {{currency}} accounts only"
    readonly convertedTo: "Converted to {{currency}}"
    readonly convertedDetails: "Each day converts at its own rate; a total's rate is their average."
    readonly converted: "≈ {{amount}}"
    readonly rate: "1 {{symbol}} = {{rate}}"
    readonly rateAndShare: "1 {{symbol}} = {{rate}} · {{share}}"
    readonly share: "{{share}} of the total"
    readonly shareUnder: "<{{share}}"
  }
  readonly archive: {
    readonly archive: "Archive"
    readonly archiving: "Archiving…"
    readonly unarchive: "Unarchive"
    readonly unarchiving: "Unarchiving…"
    readonly banner: "<b>This workspace is archived.</b> It is read-only: everything in it stays, nothing can be added or changed."
  }
  readonly newWorkspaceBanner: {
    readonly text: "<b>This workspace is new and empty.</b> You can import your history from another app now. Anything you add yourself closes import for good."
    readonly action: "Import history"
  }
  readonly cookieNotice: {
    readonly label: "Cookies"
    readonly text: "This website uses only strictly necessary cookies, such as those that keep you signed in. They hold no personal details, are not shared with third parties and are not used for analytics, advertising or tracking."
    readonly dismiss: "Got it"
  }
  readonly home: {
    readonly signIn: "Sign in"
    readonly headline: "Know where your money went, and where it is."
    readonly lead: "fintrace keeps your accounts, operations and transfers in one ledger, and works out every balance and total for you."
    readonly signInTo: "Sign in to fintrace"
    readonly features: "Features"
    readonly accounts: {
      readonly title: "Every account in one place"
      readonly text: "Balances computed from your own history, checked against the figures your bank shows."
    }
    readonly transfers: {
      readonly title: "Transfers that add up"
      readonly text: "Move money between accounts and currencies without counting it twice as income or expense."
    }
    readonly history: {
      readonly title: "Bring your history"
      readonly text: "Import an existing record into a fresh workspace and carry on from where you were."
    }
  }
  readonly notFound: {
    readonly title: "Page not found"
    readonly back: "Go to your workspaces"
  }
  readonly info: {
    readonly privacy: "Privacy"
    readonly terms: "Terms"
    readonly help: "Help"
    readonly updated: "Last updated {{date}}"
    readonly contents: "On this page"
  }
  readonly noAccess: {
    readonly title: "No access"
    readonly text: "You are signed in, but this account has not been given access to fintrace. Ask whoever runs it to grant access, or sign out and use another account."
  }
  readonly routeError: {
    readonly title: "Something went wrong"
    readonly text: "This page could not be shown. Reloading usually helps."
    readonly home: "Go to your workspaces"
  }
  readonly overview: {
    readonly summary: "Summary"
    readonly whereMoneyWent: "Expense breakdown"
    readonly allStatistics: "All statistics →"
    readonly expensesByMonth: "Expenses by month"
    readonly noExpenses: "No expenses over the past year."
    readonly allAccounts: "All accounts →"
    readonly balance: "Balance"
    readonly allCharts: "All charts →"
  }
  readonly change: {
    readonly up: "Up"
    readonly down: "Down"
    readonly versus: "vs {{date}}"
    readonly since: "since {{month}}"
    readonly lastDays_one: "in {{count}} day"
    readonly lastDays_other: "in {{count}} days"
    readonly rowsVersus: "Changes are vs {{date}}."
    readonly rowsSince: "Changes are since {{month}}."
    readonly rowsSinceFirst: "Changes are since each account's first month."
  }
  readonly accounts: {
    readonly empty: "No accounts yet."
    readonly span_one: "Each card's chart and change cover the last day."
    readonly span_other: "Each card's chart and change cover the last {{count}} days."
    readonly card: {
      readonly label: "{{name}}, {{currency}}, balance {{balance}}"
      readonly labelUp_one: "{{name}}, {{currency}}, balance {{balance}}, net up {{amount}} in the last day"
      readonly labelUp_other: "{{name}}, {{currency}}, balance {{balance}}, net up {{amount}} in the last {{count}} days"
      readonly labelDown_one: "{{name}}, {{currency}}, balance {{balance}}, net down {{amount}} in the last day"
      readonly labelDown_other: "{{name}}, {{currency}}, balance {{balance}}, net down {{amount}} in the last {{count}} days"
    }
    readonly add: "Add account"
    readonly create: {
      readonly title: "New account"
      readonly text: "An account holds money in one currency, such as a bank account, a card or cash."
      readonly closesImport: "An account holds money in one currency. Adding one closes import for this workspace for good."
      readonly namePlaceholder: "Current account"
      readonly currency: "Currency"
      readonly initialBalance: "Balance today (optional)"
      readonly initialBalanceHint: "What the account holds now, negative for a debt. Leave it empty to start from zero."
      readonly action: "Add account"
      readonly creating: "Adding…"
    }
    readonly actions: "Actions for {{name}}"
    readonly edit: {
      readonly action: "Edit"
      readonly title: "Edit {{name}}"
    }
    readonly archive: "Archive"
    readonly archived: {
      readonly title: "Archived"
      readonly text: "Archived accounts keep their history and balance but take no new entries. Restore one to use it again."
    }
    readonly restore: "Restore"
    readonly restoring: "Restoring…"
  }
  readonly anchors: {
    readonly record: {
      readonly action: "Record balance"
      readonly title: "Record the balance of {{name}}"
      readonly text: "Enter what the account holds now, as counted or on a statement. The difference from what fintrace computed is kept and shown in the account's history."
      readonly closesImport: "Enter what the account holds now, as counted or on a statement. Recording a balance closes import for this workspace for good."
      readonly value: "Balance now, {{currency}}"
      readonly hint: "What fintrace computes now; change it to what you counted. Negative for a debt."
    }
    readonly delete: {
      readonly action: "Delete the latest recorded balance"
      readonly title: "Delete recorded balance?"
      readonly text: "To fix a mistyped value, delete it and record it again."
      readonly recorded: "Recorded"
      readonly balance: "Balance"
      readonly change: "{{before}} → {{after}}"
      readonly fromOperations: "from operations only"
      readonly confirm: "Delete"
      readonly deleting: "Deleting…"
    }
  }
  readonly categories: {
    readonly childCount_one: "{{count, number}} subcategory"
    readonly childCount_other: "{{count, number}} subcategories"
    readonly holdHint: "Press and hold a category to edit, move or archive it."
    readonly actions: "Actions for {{name}}"
    readonly fixedText: "Operations saved without a category land here. It cannot be edited, moved or archived."
    readonly add: "New category"
    readonly addSubcategory: "New subcategory"
    readonly remove: "Remove"
    readonly create: {
      readonly title: "New category"
      readonly subcategoryTitle: "New subcategory in {{name}}"
      readonly closesImport: "Adding a category closes import for this workspace for good."
      readonly action: "Add"
      readonly creating: "Adding…"
    }
    readonly edit: {
      readonly action: "Edit"
      readonly title: "Edit {{name}}"
    }
    readonly move: {
      readonly action: "Move"
      readonly title: "Move {{name}}"
      readonly text: "Its subcategories move with it. Past operations stay where they are filed."
      readonly topLevel: "Top level"
    }
    readonly archive: {
      readonly action: "Archive"
      readonly archiving: "Archiving…"
      readonly title: "Archive {{name}}?"
      readonly text: "Its subcategories are archived with it. Past operations stay filed where they are, but nothing new can be filed here. Restoring it later brings back this category alone."
    }
    readonly archived: {
      readonly toggle_one: "{{count, number}} archived"
      readonly toggle_other: "{{count, number}} archived"
      readonly text: "Restoring brings back one category. Its subcategories stay archived and appear here once it is back."
      readonly restore: "Restore"
      readonly restoring: "Restoring…"
      readonly restoreName: "Restore {{name}}"
    }
  }
  readonly operations: {
    readonly add: "Add operation"
    readonly feed: "History"
    readonly kind: {
      readonly EXPENSE: "Expense"
      readonly INCOME: "Income"
      readonly TRANSFER: "Transfer"
    }
    readonly form: {
      readonly title: "New operation"
      readonly noAccounts: "An operation is recorded on an account, and this workspace has none open. Add one first."
      readonly toAccounts: "Go to accounts"
      readonly kind: "Kind"
      readonly amount: "Amount"
      readonly account: "Account"
      readonly category: "Category"
      readonly more: "More"
      readonly less: "Less"
      readonly search: "Search"
      readonly searchCategories: "Search categories"
      readonly noCategory: "No category found."
      readonly manageCategories: "Manage categories"
      readonly searchAccounts: "Search accounts"
      readonly noAccount: "No account found."
      readonly occurredAt: "Date and time"
      readonly time: "Time"
      readonly now: "Now"
      readonly today: "Today"
      readonly yesterday: "Yesterday"
      readonly outsideGap: {
        readonly AFTER: "Not before the balance recorded at {{at}}: this operation will not explain its difference."
        readonly BEFORE: "Not after the previous balance, recorded at {{at}}: this operation will not explain this difference."
      }
      readonly comment: "Comment (optional)"
      readonly commentPlaceholder: "Comment"
      readonly submit: {
        readonly EXPENSE: "Add expense"
        readonly INCOME: "Add income"
      }
      readonly adding: "Adding…"
      readonly editTitle: "Edit operation"
      readonly save: "Save"
      readonly saving: "Saving…"
      readonly delete: "Delete"
      readonly repeat: "Repeat"
    }
  }
  readonly transfers: {
    readonly form: {
      readonly title: "New transfer"
      readonly editTitle: "Edit transfer"
      readonly from: "From"
      readonly to: "To"
      readonly swap: "Swap the accounts"
      readonly amount: "Amount"
      readonly amountSent: "Amount sent"
      readonly amountReceived: "Amount received"
      readonly needTwoAccounts: "A transfer moves money between two accounts, and this workspace has fewer than two open. Add another first."
      readonly submit: "Add transfer"
    }
  }
  readonly feed: {
    readonly empty: "No operations yet."
    readonly onDay: "Income and expenses on {{date}}"
    readonly allDays: "Show every day"
    readonly planned: "Planned"
    readonly operationDeleted: "Operation deleted."
    readonly transferDeleted: "Transfer deleted."
    readonly undo: "Undo"
    readonly operationActions: "Actions for this operation"
    readonly transferActions: "Actions for this transfer"
    readonly fromTo: "{{source}} → {{target}}"
    readonly rate: "Rate {{rate}}"
    readonly balance: "Balance {{amount}}"
    readonly run_one: "{{count}} operation"
    readonly run_other: "{{count}} operations"
    readonly runInAccount_one: "{{count}} operation · {{account}}"
    readonly runInAccount_other: "{{count}} operations · {{account}}"
    readonly toNewest: "Back to the newest"
    readonly pendingName: "…"
    readonly accountAndComment: "{{account}} · {{comment}}"
    readonly anchor: "Balance recorded"
    readonly unaccounted: "Not accounted for"
    readonly bookIt: "Book it as an operation"
    readonly anchors: "Recorded balances"
    readonly newerAnchor: "Newer recorded balance"
    readonly olderAnchor: "Older recorded balance"
  }
  readonly statistics: {
    readonly transfersCounted: "Transfers counted as income and expenses"
    readonly tabs: {
      readonly label: "Statistics sections"
      readonly summary: "Summary"
      readonly categories: "Categories"
      readonly cashFlow: "Cash flow"
      readonly accounts: "Accounts"
      readonly habits: "Habits"
    }
    readonly accounts: {
      readonly asOf: "Balances at the end of {{date}}"
      readonly byAccount: "By account"
      readonly byCurrency: "By currency"
      readonly everyAccount: "Balances by currency cover every account. Clear the account filter to see them."
      readonly none: "No accounts in this selection."
    }
    readonly habits: {
      readonly spendingDays: "Spending days"
      readonly weekdays: "Spending by weekday"
      readonly weekdaysPeak: "<b>{{weekday}}</b> is your most expensive day: <b>{{percent}} more</b> than average."
      readonly weekdaysLow: "<b>{{weekday}}</b> is your least expensive day: <b>{{percent}} less</b> than average."
      readonly weekdaysLowNothing: "<b>{{weekday}}</b> is your least expensive day: <b>nothing spent</b>."
      readonly weekdaysScope: "Average per weekday · {{from}} – {{to}}"
      readonly avgPerDay: "Avg per day {{amount}}"
      readonly weekdaysMean: "average"
      readonly weekdaysAbove: "Above daily average"
      readonly weekdaysBelow: "Below"
      readonly weekdaysEmpty: "No spending in this period."
    }
    readonly cashFlow: {
      readonly label: "Months of {{year}}"
      readonly empty: "No income or expenses in this period."
    }
    readonly summary: {
      readonly gap: "No operations after {{last}}. The charts show {{from}} to {{last}}."
      readonly gapEmpty: "No operations after {{last}}, so this period has none."
      readonly topExpenses: "Top expenses"
      readonly topIncome: "Top income"
      readonly accounts: "Accounts"
      readonly allCategories: "All categories →"
      readonly allAccounts: "All accounts →"
    }
    readonly years: {
      readonly title: "Balance by year"
      readonly today: "<b>{{total}}</b> today"
      readonly headline: "<b>{{total}}</b> today · <change>{{change}}</change> since the start of {{year}}"
      readonly headlineRatio: "<b>{{total}}</b> today · <change>{{change}}</change> since the start of {{year}} ({{percent}})"
      readonly fullYear: "{{year}} · full year"
      readonly soFar: "{{year}} · so far"
      readonly allTime: "All time · since {{year}}"
      readonly overYear: "{{percent}} over the year"
      readonly overHistory: "{{percent}} since the start of {{year}}"
      readonly start: "Start"
      readonly end: "End"
      readonly income: "Income"
      readonly expenses: "Expenses"
      readonly saved: "Saved of income"
      readonly grew: "Balance grew"
      readonly fell: "Balance fell"
      readonly toDate: "Year to date"
      readonly pick: "Years"
      readonly yearButton: "{{year}}: {{change}}, end {{end}}"
      readonly noChange: "{{year}}: end {{end}}"
      readonly ratesIncluded: "Each year-end is converted at its own day's rate, so a change includes exchange-rate movement."
    }
    readonly expenses: "Expenses"
    readonly income: "Income"
    readonly period: "Period"
    readonly previousMonth: "Previous month"
    readonly nextMonth: "Next month"
    readonly pickMonth: "{{month}}, pick another month"
    readonly previousYear: "Previous year"
    readonly nextYear: "Next year"
    readonly pickYear: "{{year}}, pick another year"
    readonly periodKind: "Period type"
    readonly month: "Month"
    readonly year: "Year"
    readonly allTime: "All time"
    readonly path: "Category path"
    readonly allExpenses: "All expenses"
    readonly allIncome: "All income"
    readonly itself: "{{name}} itself"
    readonly noExpenses: "No expenses in this period"
    readonly noIncome: "No income in this period"
  }
  readonly filters: {
    readonly accounts: "Accounts"
    readonly allAccounts: "All accounts"
    readonly accountsPicked_one: "{{count}} account"
    readonly accountsPicked_other: "{{count}} accounts"
    readonly selected: "{{count}} of {{total}} selected"
    readonly all: "All"
    readonly none: "None"
    readonly showArchived: "Show archived"
    readonly hideArchived: "Hide archived"
    readonly currenciesAccounts: "{{currencies}} · {{accounts}}"
    readonly accountsOf: "{{count}} of {{total}} accounts"
    readonly currencyAccounts: "{{currency}} accounts"
    readonly displayCurrency: "display currency"
    readonly approx: "≈ {{amount}}"
    readonly showTotalsIn: "Show totals in"
    readonly reset: "Clear"
    readonly rate: "1 {{symbol}} = {{rate}} {{currency}}"
    readonly apply: "Apply"
    readonly categories: "Categories"
    readonly allCategories: "All categories"
    readonly categoriesPicked_one: "{{count}} category"
    readonly categoriesPicked_other: "{{count}} categories"
    readonly archivedCategory: "{{name}} (archived)"
    readonly EXPENSE: "Expenses"
    readonly INCOME: "Income"
    readonly everyEXPENSE: "All expenses"
    readonly everyINCOME: "All income"
    readonly categoryKind: "Category kind"
    readonly searchCategories: "Search categories"
    readonly noCategoryMatches: "No categories match."
    readonly subcategories: "{{name}} subcategories"
    readonly subcategoriesOf: "{{count}} of {{total}} subcategories"
    readonly categoriesSelected_one: "{{count}} category selected"
    readonly categoriesSelected_other: "{{count}} categories selected"
    readonly matchNothing: "No operations match these filters."
    readonly clear: "Clear filters"
  }
  readonly charts: {
    readonly archivedAccount: "{{name}} (archived)"
    readonly range: "Range"
    readonly presets: {
      readonly "1M": "1M"
      readonly "3M": "3M"
      readonly "6M": "6M"
      readonly "1Y": "1Y"
      readonly ALL: "All"
    }
    readonly balanceIn: "Balance in {{currency}}"
    readonly cashflowIn: "Income and expenses in {{currency}}"
    readonly balanceInAll: "Balance in {{currency}} (all currencies)"
    readonly cashflowInAll: "Income and expenses in {{currency}} (all currencies)"
    readonly partlyCovered: "Partly converted: {{currencies}} not included in some periods"
    readonly notConverted: "No rates for this period, so nothing could be converted"
    readonly summary: {
      readonly label: "Period summary"
      readonly income: "Income"
      readonly expenses: "Expenses"
      readonly net: "Net"
      readonly saved: "Saved"
    }
    readonly empty: "No balance recorded yet. Add an account with its balance, or import a dump."
    readonly cashflow: {
      readonly income: "Income"
      readonly expense: "Expenses"
      readonly net: "Net"
      readonly operations: "Operations"
    }
  }
  readonly heatmap: {
    readonly title: "Daily spending"
    readonly label: "Daily activity"
    readonly yearLabel: "Daily activity in {{year}}"
    readonly figure: {
      readonly SPENDING: "spent"
      readonly INCOME: "income"
      readonly NET: "net"
    }
    readonly figureLabel: {
      readonly SPENDING: "Spent"
      readonly INCOME: "Income"
      readonly NET: "Net"
    }
    readonly transactions_one: "{{count}} transaction"
    readonly transactions_other: "{{count}} transactions"
    readonly scope: "{{from}} – {{to}} · {{currency}} accounts"
    readonly scopeConverted: "{{from}} – {{to}} · <rates>Converted to {{currency}}</rates>"
    readonly countedAll: "Transactions are counted in every currency."
    readonly mode: "Show"
    readonly modes: {
      readonly SPENDING: "Spending"
      readonly INCOME: "Income"
      readonly NET: "Net flow"
    }
    readonly period: "Period"
    readonly lastYear: "Last 12 months"
    readonly avgPerDay: "Avg per day"
    readonly noSpendDays: "No-spend days"
    readonly longestStreak: "Longest no-spend streak"
    readonly biggestDay: "Biggest day"
    readonly days_one: "{{count}} day"
    readonly days_other: "{{count}} days"
    readonly biggest: "{{amount}} · {{date}}"
    readonly selectedDay: "Selected day"
    readonly daySpent: "Spent"
    readonly dayIncome: "Income"
    readonly againstAverage: "<change>{{percent}}</change> vs your average {{weekday}}"
    readonly atAverage: "Same as your average {{weekday}}"
    readonly ofIncome: "{{percent}} of income"
    readonly kept: "{{percent}} of income saved"
    readonly overspent: "{{percent}} of income overspent"
    readonly openInFeed: "Open in feed →"
    readonly less: "Less"
    readonly more: "More"
    readonly out: "Out"
    readonly in: "In"
    readonly cell: {
      readonly SPENDING: "{{date}} · {{amount}} spent"
      readonly INCOME: "{{date}} · {{amount}} income"
      readonly NET: "{{date}} · net {{amount}}"
      readonly nothing: "{{date}} · nothing recorded"
      readonly future: "{{date}} · not yet"
      readonly outside: "{{date}} · outside the period"
    }
  }
  readonly preferences: {
    readonly title: "Preferences"
    readonly empty: "Nothing to set yet."
  }
  readonly workspaces: {
    readonly title: "Your workspaces"
    readonly hello: "Hello, {{name}}"
    readonly find: "Find a workspace"
    readonly new: "New workspace"
    readonly intro: "A workspace holds one set of accounts, categories and operations. Create one to start."
    readonly createHint: "Start empty, or import your history"
    readonly archived: "Archived"
    readonly created: "Created {{date}}"
    readonly currency: "Currency"
  }
  readonly workspaceNew: {
    readonly title: "New workspace"
    readonly panel: "Workspace"
    readonly namePlaceholder: "Personal"
    readonly defaultName: "My finances"
    readonly defaultNameNumbered: "My finances {{n}}"
    readonly howToStart: "How to start"
    readonly empty: {
      readonly title: "Start empty"
      readonly text: "Set up categories and accounts next."
    }
    readonly import: {
      readonly title: "Import history"
      readonly text: "Bring your records in from another app first. Possible only while the workspace is empty."
    }
    readonly create: "Create workspace"
    readonly step: "{{n}} of {{total}}"
    readonly next: "Next"
    readonly back: "Back"
    readonly skip: "Skip"
    readonly open: "Open workspace"
    readonly sending: "Creating… {{sent}} of {{total}}"
    readonly failed: {
      readonly title: "The workspace was created, but not everything in it"
      readonly text: "Not created:"
      readonly retry: "Retry"
      readonly open: "Open workspace"
    }
    readonly defaultAccounts: {
      readonly current: "Current"
      readonly savings: "Savings"
      readonly cash: "Cash"
    }
    readonly defaultCategories: {
      readonly food: "Food"
      readonly groceries: "Groceries"
      readonly cafes: "Cafes"
      readonly restaurants: "Restaurants"
      readonly delivery: "Delivery"
      readonly home: "Home"
      readonly rent: "Rent"
      readonly utilities: "Utilities"
      readonly internet: "Internet"
      readonly mobilePhone: "Mobile phone"
      readonly appliances: "Appliances"
      readonly repairs: "Repairs"
      readonly transport: "Transport"
      readonly publicTransport: "Public transport"
      readonly fuel: "Fuel"
      readonly taxi: "Taxi"
      readonly parking: "Parking"
      readonly carService: "Car service"
      readonly health: "Health"
      readonly pharmacy: "Pharmacy"
      readonly doctor: "Doctor"
      readonly dental: "Dental"
      readonly fitness: "Fitness"
      readonly clothes: "Clothes"
      readonly entertainment: "Entertainment"
      readonly cinema: "Cinema"
      readonly hobbies: "Hobbies"
      readonly travel: "Travel"
      readonly flights: "Flights"
      readonly hotels: "Hotels"
      readonly excursions: "Excursions"
      readonly attractions: "Attractions"
      readonly museums: "Museums"
      readonly souvenirs: "Souvenirs"
      readonly gifts: "Gifts"
      readonly flowers: "Flowers"
      readonly celebrations: "Celebrations"
      readonly charity: "Charity"
      readonly subscriptions: "Subscriptions"
      readonly streaming: "Streaming"
      readonly software: "Software"
      readonly personalCare: "Personal care"
      readonly hairdresser: "Hairdresser"
      readonly beautySalon: "Beauty salon"
      readonly cosmetics: "Cosmetics"
      readonly accessories: "Accessories"
      readonly jewelry: "Jewelry"
      readonly education: "Education"
      readonly family: "Family"
      readonly kids: "Kids"
      readonly pets: "Pets"
      readonly partner: "Partner"
      readonly relatives: "Relatives"
      readonly feesAndTaxes: "Fees and taxes"
      readonly taxes: "Taxes"
      readonly fees: "Fees"
      readonly fines: "Fines"
      readonly documents: "Documents"
      readonly insurance: "Insurance"
      readonly salary: "Salary"
      readonly bonus: "Bonus"
      readonly freelance: "Freelance"
      readonly interest: "Interest"
      readonly investments: "Investments"
      readonly rentalIncome: "Rental income"
      readonly cashback: "Cashback"
      readonly transfer: "Transfer"
    }
    readonly nameProblem: {
      readonly required: "Enter a name"
      readonly tooLong: "At most 60 characters"
      readonly characters: "Use visible characters; no tabs, special spaces or joined emoji"
      readonly duplicate: "A category here already has this name"
    }
    readonly categories: {
      readonly expenseCaption: "A starting set of expense categories. Edit, remove or add any of them before creating."
      readonly incomeCaption: "A starting set of income categories. Edit, remove or add any of them before creating."
      readonly holdHint: "Press and hold a category to edit or remove it."
    }
    readonly imported: {
      readonly expenseCaption: "The expense categories that came with your history. Changes are saved as you make them; Next leaves them as they are."
      readonly incomeCaption: "The income categories that came with your history. Changes are saved as you make them; Next leaves them as they are."
      readonly accountsCaption: "The accounts that came with your history. Changes are saved as you make them."
    }
    readonly accounts: {
      readonly caption: "Accounts"
      readonly add: "Add account"
      readonly noBalance: "no balance yet"
      readonly remove: "Remove {{name}}"
      readonly confirm: "Add"
    }
  }
  readonly settings: {
    readonly title: "Workspace settings"
    readonly general: "General"
    readonly archive: {
      readonly title: "Archive"
      readonly active: "An archived workspace is read-only: everything in it stays, nothing can be added or changed. You can unarchive it at any time."
      readonly action: "Archive workspace"
      readonly archived: "This workspace is archived and read-only. Unarchive it from the notice at the top of the page."
      readonly new: "A new workspace has nothing to archive yet. It becomes active with its first entry or a successful import."
      readonly importing: "An import is running. The workspace can be archived once it has finished."
    }
    readonly delete: {
      readonly title: "Delete workspace"
      readonly text: "Deletion cannot be undone. The workspace and all its accounts, operations and history become unreachable at once. To keep it out of sight instead, archive it."
      readonly action: "Delete workspace…"
      readonly confirmTitle: "Delete “{{name}}”?"
      readonly confirmText: "This cannot be undone. Every account, operation and balance in this workspace becomes unreachable immediately."
      readonly typeToConfirm: "Type <b>{{name}}</b> to confirm"
      readonly confirm: "Delete forever"
      readonly deleting: "Deleting…"
    }
  }
  readonly import: {
    readonly title: "Import history"
    readonly importing: "Importing…"
    readonly importingText: "Reading the file and writing it into {{workspace}}. This can take a minute; keep this page open."
    readonly intro: "Everything in the file arrives in one step: accounts, categories, operations, transfers and balances. If anything in it is refused, nothing is imported and the workspace stays empty."
    readonly from: "Import from"
    readonly drop: "<desktop>Drop the file here, or </desktop><u>choose a file</u>"
    readonly fileHint: "{{file}}, up to {{size}}"
    readonly chosen: "{{size}} · choose another"
    readonly tooBig: "This file is {{size}}; {{source}} imports accept up to {{max}}."
    readonly submit: "Import"
    readonly running: {
      readonly title: "An import is running"
      readonly text: "Another import into this workspace has not finished yet. Come back in a minute."
    }
    readonly closed: {
      readonly title: "Import is closed"
      readonly text: "History can be imported only into a new, empty workspace, and {{workspace}} is no longer new. To import history, create a workspace for it."
      readonly action: "New workspace"
    }
    readonly done: "Imported into {{workspace}}"
    readonly counts: {
      readonly accounts: "Accounts"
      readonly categories: "Categories"
      readonly operations: "Operations"
      readonly transfers: "Transfers"
      readonly anchors: "Recorded balances"
    }
    readonly open: "Open the workspace"
    readonly failed: "Nothing was imported"
    readonly refused: "The file was refused."
    readonly stillEmpty: "{{workspace}} is still empty, so you can fix the file and try again."
    readonly affected: "{{entities}} affected"
    readonly affectedField: "{{entities}} affected · field {{field}}"
    readonly more_one: "And {{count, number}} more problem."
    readonly more_other: "And {{count, number}} more problems."
    readonly retry: "Choose another file"
    readonly timedOut: {
      readonly checking: {
        readonly title: "The connection gave up before the import answered"
        readonly text: "The import may still be running. This page checks every few seconds; keep it open."
      }
      readonly landed: "The import finished after the connection gave up, so its summary was lost; everything in the file arrived."
      readonly lost: "The import did not finish, so nothing was kept. {{workspace}} is still empty, so you can try again."
    }
    readonly notes: "Import notes"
    readonly error: "Error"
    readonly warning: "Warning"
    readonly diagnostic: "{{label}}: {{count, number}}"
    readonly diagnosticDetail: "{{detail}} · {{count, number}}"
  }
  readonly importSources: {
    readonly mok: {
      readonly file: "A .mok file exported from MOK"
    }
  }
  readonly importProblem: {
    readonly WRONG_UUID_VERSION: "Malformed identifier"
    readonly DUPLICATED_ENTITY_ID_WITHIN_SECTION: "Duplicate record"
    readonly DUPLICATED_ENTITY_ID_ACROSS_SECTIONS: "Duplicate record"
    readonly UNRESOLVED_REFERENCE: "Missing reference"
    readonly CYCLIC_REFERENCES: "Circular reference"
    readonly REFUSED_BY_COMMAND: "Refused by fintrace"
  }
  readonly importDiagnostic: {
    readonly UNSUPPORTED_RECORD: "Records skipped as unsupported"
    readonly UNKNOWN_CURRENCY: "Records skipped for an unknown currency"
    readonly UNRESOLVED_REFERENCE: "Records with a missing reference"
    readonly SOURCE_ANOMALY: "Irregularities in the source"
  }
  readonly entities: {
    readonly OPERATION_one: "{{count, number}} operation"
    readonly OPERATION_other: "{{count, number}} operations"
    readonly ACCOUNT_one: "{{count, number}} account"
    readonly ACCOUNT_other: "{{count, number}} accounts"
    readonly CATEGORY_one: "{{count, number}} category"
    readonly CATEGORY_other: "{{count, number}} categories"
    readonly TRANSFER_one: "{{count, number}} transfer"
    readonly TRANSFER_other: "{{count, number}} transfers"
    readonly BALANCE_ANCHOR_one: "{{count, number}} recorded balance"
    readonly BALANCE_ANCHOR_other: "{{count, number}} recorded balances"
  }
  readonly iconNames: {
    readonly general: {
      readonly income: "Income"
      readonly expense: "Expense"
      readonly others: "Others"
      readonly misc: "Miscellaneous"
    }
    readonly finance: {
      readonly card: "Card"
      readonly account: "Bank account"
      readonly safe: "Safe"
      readonly cash: "Cash"
      readonly wallet: "Wallet"
      readonly savings: "Savings"
      readonly interest: "Interest"
      readonly loan: "Loan"
      readonly insurance: "Insurance"
      readonly investment: "Investments"
      readonly crypto: "Crypto"
      readonly taxes: "Taxes"
      readonly fines: "Fines"
      readonly fees: "Fees"
      readonly exchange: "Exchange"
      readonly refund: "Refund"
      readonly cashback: "Cashback"
    }
    readonly work: {
      readonly salary: "Salary"
      readonly freelance: "Freelance"
      readonly bonus: "Bonus"
      readonly business: "Business"
      readonly rental: "Rental income"
      readonly pension: "Pension"
    }
    readonly food: {
      readonly groceries: "Groceries"
      readonly restaurant: "Restaurant"
      readonly cafe: "Cafe"
      readonly "fast-food": "Fast food"
      readonly bakery: "Bakery"
      readonly sweets: "Sweets"
      readonly lunch: "Lunch"
      readonly fruit: "Fruit"
      readonly delivery: "Delivery"
      readonly alcohol: "Alcohol"
      readonly bar: "Bar"
    }
    readonly transport: {
      readonly "public-transport": "Public transport"
      readonly train: "Train"
      readonly tram: "Tram"
      readonly taxi: "Taxi"
      readonly vehicle: "Car"
      readonly fuel: "Fuel"
      readonly parking: "Parking"
      readonly "car-service": "Car service"
      readonly bike: "Bike"
      readonly flight: "Flight"
      readonly ferry: "Ferry"
    }
    readonly travel: {
      readonly trip: "Trip"
      readonly hotel: "Hotel"
      readonly sightseeing: "Sightseeing"
      readonly abroad: "Abroad"
      readonly camping: "Camping"
      readonly museum: "Museum"
    }
    readonly home: {
      readonly house: "House"
      readonly rent: "Rent"
      readonly utilities: "Utilities"
      readonly water: "Water"
      readonly heating: "Heating"
      readonly internet: "Internet"
      readonly phone: "Mobile phone"
      readonly tv: "TV"
      readonly furniture: "Furniture"
      readonly repair: "Repairs"
      readonly renovation: "Renovation"
      readonly appliances: "Appliances"
      readonly garden: "Garden"
      readonly bills: "Bills"
    }
    readonly health: {
      readonly medical: "Health"
      readonly doctor: "Doctor"
      readonly hospital: "Hospital"
      readonly pharmacy: "Pharmacy"
      readonly vaccination: "Vaccination"
      readonly dental: "Dental"
      readonly optics: "Optics"
      readonly therapy: "Therapy"
      readonly fitness: "Fitness"
    }
    readonly personal: {
      readonly beauty: "Beauty"
      readonly smoking: "Smoking"
      readonly documents: "Documents"
    }
    readonly shopping: {
      readonly clothes: "Clothes"
      readonly shoes: "Shoes"
      readonly accessories: "Accessories"
      readonly jewelry: "Jewelry"
      readonly purchases: "Purchases"
      readonly electronics: "Electronics"
      readonly gadgets: "Gadgets"
      readonly parcels: "Parcels"
    }
    readonly family: {
      readonly kids: "Kids"
      readonly toys: "Toys"
      readonly school: "School"
      readonly pets: "Pets"
      readonly "pet-supplies": "Pet supplies"
      readonly relatives: "Relatives"
      readonly partner: "Partner"
      readonly men: "Men"
      readonly women: "Women"
      readonly couple: "Couple"
      readonly family: "Family"
    }
    readonly leisure: {
      readonly education: "Education"
      readonly books: "Books"
      readonly photo: "Photo"
      readonly hobby: "Hobby"
      readonly hiking: "Hiking"
      readonly flowers: "Flowers"
    }
    readonly entertainment: {
      readonly events: "Events"
      readonly cinema: "Cinema"
      readonly theatre: "Theatre"
      readonly concerts: "Concerts"
      readonly games: "Games"
      readonly party: "Party"
      readonly "sport-events": "Sport events"
      readonly nightlife: "Nightlife"
      readonly attractions: "Attractions"
    }
    readonly online: {
      readonly shopping: "Online shopping"
      readonly subscriptions: "Subscriptions"
      readonly streaming: "Streaming"
      readonly music: "Music"
      readonly apps: "Apps"
      readonly cloud: "Cloud"
      readonly software: "Software"
      readonly hosting: "Hosting"
      readonly ai: "AI"
    }
    readonly giving: {
      readonly charity: "Charity"
      readonly religion: "Religion"
      readonly gift: "Gift"
      readonly flowers: "Bouquet"
    }
  }
  readonly iconPicker: {
    readonly open: "Choose an icon"
    readonly current: "Icon: {{label}}"
    readonly none: "No icon"
    readonly search: "Search icons, e.g. food, taxi, rent"
    readonly searchLabel: "Search icons"
    readonly chipsLabel: "Icon groups"
    readonly empty: "No icons match"
    readonly chips: {
      readonly all: "All"
      readonly money: "Money"
      readonly work: "Work"
      readonly food: "Food"
      readonly transport: "Transport"
      readonly home: "Home"
      readonly health: "Health"
      readonly leisure: "Leisure"
      readonly shopping: "Shopping"
      readonly people: "People"
    }
  }
}
export default messages
