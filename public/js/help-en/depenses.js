// Listo guide in English: “Expenses” chapter (see public/js/help-content-en.js).
export default {
  id: 'depenses',
  title: 'Shared expenses',
  blocks: [
    'An expense group brings together the people of a weekend, a flat share or a dinner: everyone notes what they paid, and Listo says who owes how much to whom. The people in a group can have a Listo account or be just a name (‘Paul’, no account).',
    'The feature is disabled at first, for each account: nothing changes until you enable it.',
  ],
  sections: [
    {
      id: 'depenses-activer',
      title: 'Enabling expenses',
      blocks: [
        'Settings, “Features”, “Expenses”: turn the switch on. The choice is yours alone, on all your devices. Disabled again, expenses disappear from your screens without erasing anything: your groups come back when you enable them again. For a guest, the Admin opens them ([[comptes]]).',
        { ul: [
          'On the phone, “Expenses” is a menu bar button, in the bar or in “More” when not everything fits ([[echeances]]), and the “Expenses” tile on Home leads there too. On a computer, the left menu has an “Expenses” entry.',
          'The Home screen has an “Expenses” tile, at the bottom, full width: your groups (five at most), each with your balance in its currency, in green with a plus sign when you are owed, in red with a minus sign when you owe. A row opens the group; the title opens the “Expenses” screen; with no group, “No groups”. Its “+” adds an expense: in your only group, or in the one you pick when you have several; with no group you can add expenses to, it creates a group. Like the other tiles, it can be hidden, moved and resized in Settings, “Home”.',
          'The “Trash” in Settings has an “Expenses” tab.',
        ] },
      ],
    },
    {
      id: 'depenses-groupes',
      title: 'Creating a group, adding people',
      blocks: [
        { ul: [
          '“Expenses” screen: one card per group, in alphabetical order, with the number of people and expenses under its name (‘4 people · 3 expenses’), and the people\'s badges.',
          '“+”, top right (“New group” when you have none): give a name (60 characters at most) and choose the currency (the euro at first; the common currencies first, then all the others). “People”: the number of people, you included (2 at first), with “−” and “+”. Each other person gets a name (‘Person 2’, ‘Person 3’…) that you can change right away or later. The group opens right away; you are its first person.',
          'An open group shows, at the top, its name, the number of people and its currency (‘4 people · Euro (€)’), and its ⋮ menu: “Group settings” and, for your groups, “Delete group”.',
          '“Group settings”: the name and the currency (owner; the currency can\'t change once there are expenses or repayments), then the people, each with their role or “No account”. “Number of people”: “+” adds a person without an account (‘Person 5’…); “−” removes the last person without an account who appears in no expense and no repayment, and stays greyed out when there is none left. Tap a person without an account to rename them (40 characters at most, a name not already in the group, case and accents ignored) or remove them from the group; a person who appears in an expense or a repayment can\'t be removed. “This is…”, in the same window, when the group is shared with an account that appears in no expense yet: choose that account, and the person becomes that account, under their first name, with their expenses. The owner and the people with the “Can edit” role manage the people without an account.',
          '“Delete group” (owner): the group goes to the “Trash” in Settings for 30 days, with its expenses; it also disappears for the people it\'s shared with. “Cancel”, in the message that follows, brings it back right away. In the “Expenses” tab of the Trash: “Restore”, “Delete for good” or “Empty the trash”.',
          'Everything also works offline: changes go out as soon as the network is back.',
        ] },
      ],
    },
    {
      id: 'depenses-ajouter',
      title: 'Adding an expense',
      blocks: [
        'In an open group, “+” at the top right (on a computer, “New expense” or the N key) opens the “New expense” window. The owner, “Can edit” and “Contributor” add expenses; with “Read only”, you only see them.',
        { ul: [
          '“Title” (100 characters at most), “Amount” in the group\'s currency (‘184’ or ‘184.50’), “Date” (today at first), each written in its field.',
          '“Paid by”: you at first, or another person in the group. “Several people”: one amount per person; “Left to split” says what is missing to reach the total.',
          '“For whom”, three ways to share. “Equal shares”: everyone is ticked at first; untick the people who are not included. “Amounts”: one amount per person (the current equal shares at first); “Left to split” must come down to zero. “Parts”: a counter per person, 1 at first (‘2 parts’ for someone who counts double; 0: not included).',
          'Each person\'s share shows live on the right. Cents that cannot be split are given one by one, in the order of the people in the group: the calculation gives the same result everywhere, and the shares always add up to the total.',
          'On a phone, the floppy disk at the top, next to the cross, adds the expense (on a computer, “Add expense” at the bottom). It is refused, with the reason, while something is missing (a title, an amount, amounts that do not add up to the total).',
        ] },
        'The group shows at the top the total of the expenses and your share, then the expenses by day, newest first: the title, who paid (‘Paid by Hugo’), the amount and your share (“not you” when you are not included). Tap an expense to edit or delete it: the owner and “Can edit” for all of them, “Contributor” for the ones they added.',
        'At the bottom of an expense\'s window: who added it and when (‘Added by Léa on December 12, 2026, 8:15 PM’), and who last edited it; the same for a repayment (‘Recorded by…’, ‘Edited by…’). The export of your data ([[exporter]]) has one file per group.',
      ],
    },
    {
      id: 'depenses-soldes',
      title: 'Balances and repayments',
      blocks: [
        'At the top of a group, next to the total and your share, “Your balance”: ‘You are owed €24.50’, ‘You owe €12.00’ or ‘Settled up’. The same balance is on the group\'s card, on the “Expenses” screen, and on a computer next to each group, in the left menu.',
        { ul: [
          'On a phone, the “Balances” tab (on a computer, the right-hand column) shows everyone\'s balance: what they paid and repaid, minus their share and what was repaid to them. In green, they are owed money; in red, they owe some.',
          '“To settle up”: the transfers that bring every balance back to zero, as few as possible (each time, the person who owes the most repays the person who is owed the most).',
          '“Repaid”, next to a transfer: the “Repayment” window opens with who, to whom and how much. Change the amount to record a partial repayment, then “Record repayment”. “New repayment”, below the transfers: a free repayment.',
          'Repayments are mixed with expenses, on their date, with their own icon (‘Chloé repaid Hugo’). Tap one to edit or delete it: same rights as for expenses.',
        ] },
      ],
    },
    {
      id: 'depenses-partager',
      title: 'Share a group',
      blocks: [
        'The owner shares a group with other Listo accounts: the group\'s ⋮ menu, “Share”, or “Share with an account” in “Group settings”. Tick the people, choose each one\'s access, then “OK”. You need to be online.',
        { ul: [
          'Each account added becomes a person of the group, under their first name, and sees the group, its expenses and the balances. If a person without an account already has that first name (‘Hugo’, written down when the group was created), that person becomes the account, with their expenses.',
          'An account marked “Does not use expenses” can still be ticked: it counts in the expenses and balances like the others, but only sees the group, its news and its notifications once expenses are enabled for it (for a guest, opened first by the Admin).',
          '“Can edit”: all expenses, repayments and people without an account. “Contributor”: add expenses and repayments, edit their own. “Read only”: view, without changing anything.',
          'Only the owner shares, changes access, renames or deletes the group. A guest account does not share its groups: the Admin does it for them.',
          '“Leave group” (⋮ menu or settings): the group disappears from your screens; your expenses stay in it, under your first name. A person whose balance is not zero cannot leave or be removed: first settle what they owe or what they are owed.',
        ] },
      ],
    },
    {
      id: 'depenses-notifications',
      title: 'Expense activity and notifications',
      blocks: [
        { ul: [
          'New activity: when someone else has added, edited or deleted an expense or a repayment since your last visit, a blue dot says so on the Home “Expenses” tile and in the left menu on a computer. Opening the group marks it as seen, on all your devices.',
          'Notifications (Notifications page, and the phone when enabled there: [[notifications]]): new expenses and new repayments in a group, one line per group that updates itself, and a group shared with you. Never what you do yourself, nor an amount.',
          'A shared group\'s ⋮ menu: “Turn off notifications” (page and phone) and “Hide new activity”, independent of each other.',
          'Expenses disabled (Settings, “Features”): no expense activity or notifications, except when a group is shared with you: tapping it opens Settings, “Features”.',
        ] },
      ],
    },
    {
      id: 'depenses-lien',
      title: 'A group\'s public link',
      blocks: [
        'To show a group to someone without an account (Paul, for example), the owner creates a public link: “Group settings”, “Public link” section. As for a list or a note: a name, a duration, an optional password, and 5 links at most.',
        { ul: [
          'The link shows the group read only: the total, the balances, “To settle up” (without a button) and the expenses and repayments, day by day. Never who added what, nor the accounts or their access.',
          'The link stops by itself at the end of its duration. It leads nowhere while the group is in the trash, and works again if it is restored in time.',
          'A guest account does not create public links.',
        ] },
      ],
    },
  ],
};
