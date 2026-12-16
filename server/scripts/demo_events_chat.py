"""
Deterministic Demo Events, RSVPs, and Live Chat Seed Fixtures.

Defines upcoming and past campus events (created by both admin and students),
RSVP attendance records, and welcoming messages across all 4 preset chat channels.
"""

# Seed upcoming and past campus events created by both admin and students
DEMO_EVENTS: tuple[dict[str, object], ...] = (
    {
        "key": "event-hackathon-2026",
        "creator_key": "cse",
        "title": "CampusBoard Spring Hackathon 2026",
        "description": (
            "24-hour inter-department hackathon focused on smart campus tools, civic tech, "
            "and AI productivity apps. Free snacks, mentor hours, and prizes for top 3 teams."
        ),
        "location": "Innovation Hub Auditorium, Building C",
        "organizer": "CSE Society & IEEE Student Branch",
        "offset_days": 5,
        "duration_hours": 8,
    },
    {
        "key": "event-career-fair",
        "creator_key": "admin",
        "title": "Annual University Career & Internship Fair",
        "description": (
            "Meet 35+ recruiters from software, telecom, power, and fintech companies. "
            "Bring updated resumes for on-the-spot internship interviews and portfolio reviews."
        ),
        "location": "Central Multipurpose Hall",
        "organizer": "Office of Career Services",
        "offset_days": 11,
        "duration_hours": 6,
    },
    {
        "key": "event-cultural-evening",
        "creator_key": "bba",
        "title": "Spring Acoustic Night & Club Showcase",
        "description": (
            "Live student band performances, poetry open mic, and booth showcases from all "
            "campus clubs under the open sky."
        ),
        "location": "Main Campus Amphitheater",
        "organizer": "Cultural Society & BBA Club",
        "offset_days": 16,
        "duration_hours": 4,
    },
    {
        "key": "event-past-orientation",
        "creator_key": "admin",
        "title": "Spring Semester Freshers Orientation",
        "description": (
            "Welcome orientation for incoming Spring 2026 students covering academic advising, "
            "library access, student clubs, and campus safety."
        ),
        "location": "Main Auditorium",
        "organizer": "Student Affairs Office",
        "offset_days": -14,
        "duration_hours": 3,
    },
)

# Seed event RSVPs (event_key, user_key)
DEMO_EVENT_RSVPS: tuple[tuple[str, str], ...] = (
    ("event-hackathon-2026", "cse"),
    ("event-hackathon-2026", "eee"),
    ("event-hackathon-2026", "bba"),
    ("event-career-fair", "cse"),
    ("event-career-fair", "eee"),
    ("event-career-fair", "bba"),
    ("event-career-fair", "admin"),
    ("event-cultural-evening", "bba"),
    ("event-cultural-evening", "cse"),
    ("event-past-orientation", "admin"),
    ("event-past-orientation", "bba"),
)

# Seed welcoming messages across the 4 preset live chat channels
DEMO_CHAT_MESSAGES: tuple[dict[str, object], ...] = (
    {
        "key": "chat-general-1",
        "channel_slug": "general",
        "sender_key": "admin",
        "content": "Welcome to #general! Feel free to share quick campus updates and say hello.",
        "minutes_ago": 90,
    },
    {
        "key": "chat-general-2",
        "channel_slug": "general",
        "sender_key": "cse",
        "content": "Hey everyone! Registration for Spring Hackathon 2026 is open on Events.",
        "minutes_ago": 75,
    },
    {
        "key": "chat-general-3",
        "channel_slug": "general",
        "sender_key": "bba",
        "content": "Just RSVPed! Looking forward to seeing cross-department teams this year.",
        "minutes_ago": 60,
    },
    {
        "key": "chat-academics-1",
        "channel_slug": "academics",
        "sender_key": "cse",
        "content": "Studying for CSE 220 midterm? We are meeting at Library Level 3 Saturday.",
        "minutes_ago": 50,
    },
    {
        "key": "chat-academics-2",
        "channel_slug": "academics",
        "sender_key": "eee",
        "content": "I'll be there around 4 PM with graph traversal practice sheets!",
        "minutes_ago": 42,
    },
    {
        "key": "chat-campus-life-1",
        "channel_slug": "campus-life",
        "sender_key": "eee",
        "content": "Robotics Club rover test starts at 3:30 PM at Engineering Plaza today.",
        "minutes_ago": 35,
    },
    {
        "key": "chat-help-1",
        "channel_slug": "help",
        "sender_key": "admin",
        "content": (
            "Need help with campus Wi-Fi, transport, or ID cards? Ask here or post on the "
            "Complain Board."
        ),
        "minutes_ago": 25,
    },
)
