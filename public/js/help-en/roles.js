// Guide de Listo en anglais : chapitre « Rôle par rôle » (voir public/js/help-content.js).
export default {
  id: 'roles',
  title: "Role by role",
  blocks: [
    "On each list, everyone has a role: owner, contributor (“Can edit”), read only, or visitor through the public link. The Admin, for their part, manages the accounts. The table below sums up who can do what; the sections that follow go into detail. A shared note has the same permissions, in a simpler form: [[notes-partage]].",
    { who: true },
  ],
  sections: [
    {
      id: 'role-admin',
      title: "Admin",
      blocks: [
        "Settings, “Administration” (visible only to an Admin): three groups, “Household”, “Shopping” and “Server”. Each row of “Household” and “Shopping” opens its page and says how many there are; “Server” is set right there.",
        { sub: "“Accounts” page" },
        { ul: [
          "“Add account” ([[creer-comptes]]).",
          "The accounts: Admin and Users first, then the guests under “Guests”, with the “Discreet” badge. Under the name: the role, then what is open to a guest (for example “Projects”, or “Lists, Projects”) or removed from a user (for example “no projects”), otherwise the two-factor authentication status; and “… only” for an account that signs in with the identity provider only.",
          "An account's ⋮ button: its page, with its “Role” and its “Allowed features” ([[roles-comptes]]), and its “Security”: “Reset password”, “Disable two-factor authentication”, “Disable account” or “Re-enable account”, “Delete account” if it has never been used (an account that owns a project, is a member of one or wrote in one has been used).",
          "Role: “User”, “Guest” or “Admin”. There's always at least one active Admin. An account that becomes an Admin must enable two-factor authentication at its next action, if it signs in with its password ([[double-auth]]).",
          "Sensitive actions: creating an account, accepting or linking an account request, changing a role, resetting a password or two-factor authentication, unlinking an account from the provider, changing its “Sign-in”, deleting an account. Listo first asks “Confirm that it's you”: your password (and your code), or, signed in with the identity provider, “Confirm with …” at the provider. The confirmation lasts 5 minutes on this device: the next actions go through without asking again.",
          "“Sign-in” (only with an identity provider, [[sso-serveur]]): “Password or …” (the default) or “… only” (…: the provider's name). Switching to “… only” asks for confirmation and signs out their devices signed in with a password right away; “Reset password” goes away. For an “… only” account that has never signed in through the provider, the page says so: the person will need to use the same username there. The choice is greyed out, with its reason, for your own account (another Admin changes it), for the last Admin who signs in with a password (they keep it, to get in if the provider is down), and when password sign-in is disabled on the server (`LISTO_LOCAL_LOGIN=off`: everyone is already “… only”).",
        ] },
        { sub: "“Stores”, “Aisles” and “Items” pages" },
        { ul: [
          "“Stores”: add a “Single” store or a “Multi” store (which groups other stores), rename, disable, delete. Once deleted, its lists have no store; a store that still has its own aisles cannot be deleted. The “Aisle numbers” button of a “Single” store opens its aisle numbers ([[allees]]).",
          "“Aisles”: grouped by store, “All stores” first. Add (choosing its store), rename, change the store, disable, delete. Once deleted, its items move to “No aisle”. Two stores can each have an aisle with the same name; an “All stores” aisle has a name of its own. An aisle only goes to a store if no list from another store, or without a store, uses it.",
          "“Items”: the memory of names typed in shopping lists. “Correct” changes a name everywhere, “Change aisle” changes the usual aisle, “Remove” takes it out of the suggestions.",
        ] },
        { sub: "“Note labels” page" },
        { ul: [
          "Note labels, shared by the whole household ([[notes]]), each marked “In use” (on at least one note) or “Not used”: never how many notes, nor which ones. It stays there even if you disabled notes for yourself.",
          "The pencil renames the label and changes its color; a name already taken by another label (ignoring capitals and accents) is refused.",
          "The trash can deletes the label, after confirmation: it is removed from its notes, without touching the notes.",
          "Labels are created from a note, by any account.",
        ] },
        { sub: "“Sign-in with an identity provider” block" },
        { ul: [
          "Sign-in with an identity provider (Authelia, Authentik, Pocket ID…): turning it on, its address, the client ID and secret, the button name; when it's off, only the switch is shown. Step by step: [[sso-serveur]].",
          "“Test” checks that Listo reaches the provider; “Save” asks you to confirm: your Listo password (and your code), or the provider if you signed in through it.",
          "A setting written in the compose is locked there. Password sign-in can only be turned off in the compose (`LISTO_LOCAL_LOGIN=off`).",
        ] },
        { sub: "“Price tracking” block" },
        { ul: [
          "“Browser name”: the name Listo shows shops when it reads a wish's page, for every wish list that tracks prices and for every site ([[suivi-prix]]). Empty, it's Listo's default name, an ordinary Chrome browser.",
          "A shop refuses the page (“Price not found yet”)? Open this block from the browser you usually use, tap “Use this device's”, then “Save”: shops then see your own browser's name. Applies from the next reading, without restarting.",
          "“Default name” empties the field; “Save” then goes back to Listo's name. One line of 8 to 200 plain characters.",
        ] },
        { sub: "“Calendar subscription” row" },
        { ul: [
          "“Calendar subscription”: each account that uses the “Agenda” can create a secret address that the calendar of its phone or computer reloads on its own ([[rendez-vous]]). Disabled at first; the switch applies right away, for every account.",
          "When disabled, addresses already created answer “not found” and the button disappears from the “Agenda”; they work again if you enable it again. To stop just one, the person uses “New address” or “Remove the address”.",
          "The address starts with `/agenda/` on Listo's public address: the proxy must let it through without asking to sign in, like the rest of Listo (a calendar cannot sign in). The token is never written in clear, neither in the database nor in the log.",
        ] },
        { sub: "“API keys” page" },
        { ul: [
          "The API, for scripts and tools, with a key created by each account ([[api-quoi]]). Disabled at first; the switch applies right away, for every account. The page also shows every account's keys (never the key itself) and revokes them: [[api-admin]].",
        ] },
        { sub: "Can / can't" },
        { ul: [
          "Can: manage accounts, stores, aisles, items and note labels, set up sign-in with an identity provider and the browser name used for price tracking; see whether a new version exists (Settings › “About”).",
          "Can't: see the content, the name or the members of other people's lists. An Admin sees a list only if it's shared with them, with the permission chosen by its owner. The same goes for notes ([[notes]]) and projects ([[projets-roles]]).",
          "Other accounts' AI assistant connections: see [[claude-connexions]].",
          "Finding out that a new version exists: [[version]].",
        ] },
      ],
    },
    {
      id: 'creer',
      title: "Owner: creating a list",
      blocks: [
        "On “Lists”, tap “+” at the top right (on a computer: “New list”). On a phone, “New list” opens in a sheet over the screen, as tall as what it contains (it grows with “Who is it for?” or the task options, then scrolls); “Save” stays at the bottom, the cross or Back closes it. Give it a title, choose the type of list (“Shopping”, “Tasks” or “Wishes”) and an icon.",
        { ul: [
          "Shopping list: also choose the store. Items are sorted by aisle, or by store for a “Multi” store.",
          "Task list: “Options for items” turns on priority, due date and assignment.",
          "“After adding” (all lists): “Stay on the list” to keep adding, or “Open item details” to fill in what you just added right away. To start with: “Stay on the list” for a shopping list, “Open item details” for the others.",
          "If the store or aisle is missing, “New store…” or “New aisle…” creates it (network connection needed). An aisle created this way belongs to the list's store (to “All stores” for a list without a store).",
        ] },
      ],
    },
    {
      id: 'modifier',
      title: "Owner: editing the list",
      blocks: [
        "The list's ⋮ menu, “Edit” (on a phone, a sheet over the list; the cross or Back takes you back to it): the title, the type, the store, the icon. For a task list, “Options for items” turns priority, due date, assignment and subtasks on or off ([[sous-taches]]); for a wish list, “Priority”. “After adding” chooses between “Stay on the list” and “Open item details”. Only the owner edits the list.",
        { ul: [
          "Changing the type doesn't erase anything. A shopping list that becomes a task list hides its aisles, its store and its barcodes; a task list that becomes a shopping list hides priority and due date. Everything comes back if the list goes back to its original type. The form reminds you of this before saving.",
          "Changing the store: each item keeps its aisle if it's also used in the new store, otherwise it goes to the aisle with the same name; failing that, it goes to “No aisle”. The “Put items in aisles” window then opens so you can choose an aisle right away (or later, from the item's details).",
          "Priority (low, normal, high) is off to start with, for a task list as well as for a wish list. Everyone sees it. Due dates exist only for task lists.",
          "Becoming a wish list, on the other hand, is permanent ([[envies]]).",
        ] },
      ],
    },
    {
      id: 'partager',
      title: "Owner: sharing and choosing permissions",
      blocks: [
        "The list's ⋮ menu (or its card's ⋯ menu), “Share”: a small choice opens, with two rows that tell you where things stand. “With people on Listo” shows who the list is shared with (‘Léa and Zoé’, or “Only you”); “With a temporary link”, the state of the public links (“No link”, ‘Active link · expires in 6 days’, ‘3 active links · the first one expires in 23 hours’…, [[lien-public]]).",
        "“With people on Listo” opens “Share with people”: one row per person. Check a person, then choose their permission at the end of their row; uncheck them to remove them. “OK” saves everything at once and takes you back to the choice; the cross closes without changing anything. You need a network connection.",
        { ul: [
          "“Edit” (“Can edit” permission): the person is a contributor ([[role-contributeur]]).",
          "“View” (“Read only” permission): the person can only read ([[role-lecture]]). This is the starting choice.",
          "You can change the permission or remove a person at any time.",
          "The other members see “People” instead of “Share”: who the list is shared with, with which permission, without being able to change anything.",
        ] },
      ],
    },
    {
      id: 'envies',
      title: "Owner: wish list",
      blocks: [
        "A wish list gathers gift ideas for one person, the recipient. The people close to them can reserve a wish ([[reserver]]). The surprise is kept: the recipient never sees that a wish is reserved, nor by whom, nor how many people are chipping in, even if they created the list themselves ([[role-beneficiaire]]).",
        { ul: [
          "“Who is it for?” is chosen when the list is created: “Me”, another account, or “Someone without an account” (a child, for example). It can't be changed afterwards, and the list can't change type anymore.",
          "A shopping or task list can become a wish list: in “Edit list”, choose “Wishes”, then “Who is it for?”. This is permanent, it needs a network connection, and nothing is erased: quantities and due dates are kept without being shown, checked items become “Received”, and its public links are stopped.",
          "If the list is for another account, that person is automatically part of it, with “Can edit”: they add their wishes themselves. In “Share with people”, their row is checked, “Recipient · Can edit”, and can't be unchecked.",
          "A wish has a name and, if you want, a link (“Open link”), an “Approximate price” (in the currency set on the server, euros by default), a note and a photo.",
          "In the list, a wish with a link has a small round blue button at the end of its row: tapping it opens the site directly, without opening the sheet. Everyone who can see the list gets this button, and so does the public link.",
          "To remove a wish's link, open its sheet and tap the red trash can at the end of “Open link”: the field is emptied and “Undo” brings it back for a few seconds. The link is only removed when you save; closing without saving keeps it. The trash can at the top deletes the whole wish.",
          "Checking a wish moves it to “Received”: only the recipient and the owner can do this; reservations are no longer shown there.",
          "When the list is for someone else, its owner sees who's chipping in and can “Remove” a participant or “Release” the wish (for example if someone has left the list). On a list for yourself (“Me”), nobody can remove a participant who has left ([[faq-orphelin]]).",
          "A wish list can't be copied (“Duplicate” isn't offered in its menu).",
        ] },
      ],
    },
    {
      id: 'suivi-prix',
      title: 'Owner: track prices',
      blocks: [
        "In a wish list, Listo can read a wish's price on its link's page by itself, keep the history and tell you when it drops. It's a list option, disabled at first.",
        { ul: [
          "To enable it: “Edit list”, in the options for wishes, “Track prices” switch. Only the owner can. Below it, “Check the price” sets how often: every 6 to 48 hours, or every 1 to 30 days (12 hours at first). The price is also checked when you add or change a link.",
          "First reading: the wish's sheet shows “Price found on the page”, with where it comes from (the product details, the page's tags…). “Use this price” puts it in “Approximate price” and follows it from then on; “No thanks” keeps your price, typed by hand, but Listo keeps recording the curve. Check that it's the right item.",
          "Then the “Tracked price” card under the price shows the latest change (‘↓ −€5.00 on Nov 20’, the arrow and the sign, never the color alone), when and on which site it was checked, and a small curve. “History” opens the full curve and the list of changes; only price changes are kept. The icon with turning arrows, at the end of the “Approximate price” field, reads the page again right away, whatever the site and at any time, even before the first price (for those who can edit the list, online, 20 times an hour at most).",
          "“Price not found yet”: the site didn't let Listo read the page, or the page gives no clear price in Listo's currency. Listo tries again at the next check; “Try again” does it right away. Meanwhile, type the price yourself. Some big sites (Amazon…) sometimes refuse automatic readings: the Admin can then show shops their own browser's name (Administration, “Price tracking”, [[role-admin]]); beyond that, it's up to them, not Listo.",
          "“Type the price yourself”: the site is protected against all automatic readings (Darty, for example, which asks you to prove you're not a robot). Listo can't read the price there and doesn't try to get past this protection: type the price in “Approximate price”. Listo still checks again at the list's frequency, in case the site changes.",
          "In the list, a wish whose price dropped less than 7 days ago carries a green ‘↓ −€5.00’ chip.",
          "“Tell me when it drops” is set for you alone, without changing anything for the others: for the whole list, in its ⋮ menu (“Stop price drop alerts” or “Alert me to price drops”); for one wish, in its sheet (“Same as the list”, “Yes” or “No”). At first every member is told, the recipient included: a price is not a reservation. Disabling the “Price drops” notification kind stops it all ([[notif-recevoir]]).",
          "To read the page, Listo's server opens it, as a browser would: the link's site sees your server's address, never anything about your lists or accounts. Listo only keeps the price and the site's name, never the page. An archived list is no longer checked. The recorded prices are not in your data export ([[exporter]]).",
        ] },
      ],
    },
    {
      id: 'lien-public',
      title: "Owner: the public link",
      blocks: [
        "“Share” (⋮ menu), then “With a temporary link”, opens “Share with a temporary link”. With no link yet, “Create link” creates an address that you send to a person without an account. They see the list as read only ([[role-visiteur]]). A note has its own public links too, with the same rules: “Share” in its ⋮ menu ([[notes-partage]]).",
        "A list (or a note) can have up to 5 links, one for each group of people: the in-laws, the neighbors… The sheet shows them one under the other, with their name, their expiration and how many times they were opened; “New link” adds one. Tap a link to see all of it, copy it or change it.",
        { ul: [
          "Link name: optional, to recognize it (“In-laws”). Only you see it, never visitors. Without a name, it's called “Link from” followed by the day it was created. “Rename” changes it.",
          "Duration: 1 hour, 24 hours, 7 days, 30 days, “Custom” or “Unlimited”. “Change duration” changes it.",
          "“Protect with a password”: the password is shown only once. Write it down.",
          "“Opened 12 times”: how many times the link was opened, and when it was last opened. Someone who opens it again within the hour only counts once, and your own openings don't count. Nothing tells who opened it.",
          "An expired link stays in the sheet, grayed out: “Change duration” makes it work again, with the same address. It counts among the 5, and it is deleted 30 days after it expired.",
          "“Stop this link” makes it unusable right away; the other links keep working.",
          "Wish list: the visitor can also reserve a wish or chip in on a gift. A reservation made through the link shows with the first name given, followed by ‘(public link)’; the owner can remove it, just like a reservation by someone close.",
        ] },
        { note: "Don't give a wish list's link to its recipient: if they open it without being signed in to Listo, they'll see which wishes are reserved (never by whom). Signed in, they see nothing about reservations." },
      ],
    },
    {
      id: 'corbeille',
      title: "Owner: duplicating, deleting, restoring",
      blocks: [
        { ul: [
          "“Duplicate” (the list's ⋮ menu) creates a copy in your name, with or without its items (all unchecked). The copy is private: the people the list is shared with, the public link and the photos are not copied.",
          "The list's ⋮ menu, “Delete”: a confirmation first reminds you what the list contains and who it's shared with. The list then disappears for everyone, and its public link stops.",
          "A deleted list stays in your “Trash” (Settings, “Lists” tab) for 30 days, then it's erased for good. Only its owner sees it there; each row shows its type, its number of items, the day it was deleted and the number of days left.",
          "The “Trash” has two tabs, “Lists” and “Notes” (your deleted notes: [[notes]]), and a third one, “Projects”, when you use projects ([[projets-corbeilles]]); each with its number when there are any. It opens on “Lists”, unless only notes (or projects) are waiting there; the chosen tab stays when you go back. If you disabled notes (Settings, “Features”) and projects are disabled too, it has no tabs: only your lists.",
          "“Restore” puts it back the way it was, for everyone it was shared with: items, each person's permission, settings, photos, reservations. It needs a network connection. Its public link doesn't come back: create it again if needed.",
          "“Delete for good” (a row's red trash can) erases the list right away, with its items and photos; “Empty the trash”, at the top, erases all the lists shown. Both ask for confirmation and need a network connection, and nothing comes back afterwards: the list can no longer be restored.",
          "The owner doesn't leave their list: they delete it, or keep it.",
        ] },
      ],
    },
    {
      id: 'archives',
      title: "Owner: archiving a list",
      blocks: [
        "A list you don't need for now (the gifts of a past Christmas, the work on a finished house…) can be put away without deleting it.",
        { ul: [
          "The list's ⋮ menu (or its card's ⋯ menu in “Lists”), “Archive”, then “Archive” in the confirmation. Only the owner archives a list.",
          "It disappears from “Lists” for everyone (you and the people it's shared with) and becomes read-only for all: nobody checks, adds or edits anything any more, you included.",
          "It no longer counts anywhere: not in the Agenda, the Home tiles, the badges, what's new, notifications or reminders. In a wish list, nobody can reserve any more.",
          "Its public link is suspended: the page says the link doesn't exist. It works again as it was when you unarchive the list, unless it has expired in the meantime.",
          "You'll find it in Settings, “Archives” (just above “Trash”): each row shows its type, its number of items, the day it was archived and by whom; tapping the row opens the list, read-only, with the “Archived · read only” banner.",
          "“Unarchive” (in Archives, in the list's banner or in its ⋮ menu) puts it back in “Lists”, for everyone, as it was: each person's permission, settings, public link. Reminders that came due while it was archived aren't sent late.",
          "You can still “Duplicate” an archived list (or someone who could edit it can): handy to start again from last year's list. You can also move it to the trash; the other people can “Leave” it. Its people don't change while it's archived.",
          "An AI assistant sees an archived list (flagged as such) but writes nothing to it; it can archive or unarchive it for you, if you are its owner ([[claude]]).",
        ] },
      ],
    },
    {
      id: 'role-contributeur',
      title: "Contributor (“Can edit”)",
      blocks: [
        { ul: [
          "Can: check, add, edit and delete items and their photo ([[quotidien]]); create a missing store or aisle; “Duplicate” the list (the copy belongs to them); reserve on a wish list (unless they're its recipient).",
          "Can't: change the title, the type or the options, share, create a public link, delete the list.",
        ] },
        "Leaving: the list's ⋮ menu, “Leave”. The list disappears from your lists; your items stay in it. The owner can share it with you again. It needs a network connection.",
      ],
    },
    {
      id: 'role-lecture',
      title: "Read only",
      blocks: [
        "The list's card and the top of the list show “Read only”.",
        { ul: [
          "Can: read the list, its items and their photos (tapping a row opens its details); sort and search; reserve a wish on a wish list; leave the list (⋮ menu, “Leave”).",
          "Can't: add, check, edit or delete anything.",
        ] },
      ],
    },
    {
      id: 'role-visiteur',
      title: "Public link visitor",
      blocks: [
        "A person without an account opens the link they were sent, without installing anything.",
        { ul: [
          "Can: read the list; tap an item to open its details (quantity, full note, aisle or store, checked or not, barcode, photo to enlarge, priority and due date if they're turned on, and a task's repeat).",
          "Wish list: see the wishes (name, note, link, price, priority, photo) and those already received; “Reserve” a free wish, “Chip in” on a gift open to others, cancel their participation. They're asked for their first name once. They only see whether a wish is reserved, never by whom or how many.",
          "Can't: edit the list, see who else has reserved.",
          "The link may ask for a password, and it stops working when it expires or when the owner stops sharing ([[faq-lien]]).",
        ] },
      ],
    },
    {
      id: 'role-beneficiaire',
      title: "Recipient of a wish list",
      blocks: [
        "The person the wish list is for adds their wishes (if they have an account) and marks them “Received”.",
        { ul: [
          "Never sees: that a wish is reserved, by whom, how many people are chipping in, or “Open to others”. Not in the list, not in What's new, not through an AI assistant ([[claude-envies]]), and not on the public link page when signed in.",
          "Can't reserve their own wishes.",
          "Only someone with access to the server (database files, backups) could read a reservation: don't give this access to the recipient if the surprise matters.",
        ] },
      ],
    },
  ],
};
