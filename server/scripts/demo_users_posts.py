"""
Deterministic Demo Users, Posts, Comments, and Votes Seed Fixtures.

Defines the 4 CampusBoard demo accounts (1 Admin + 3 Students across CSE, EEE,
and BBA) along with realistic Feed posts, Complain Board tickets (including
anonymous), 1-level nested comments, and votes.
"""

import uuid
from dataclasses import dataclass

# Shared password for all 4 CampusBoard demo accounts (used by 1-click Demo Login)
DEMO_ACCOUNT_PASSWORD = "CampusBoard@2026"


# Generate a deterministic UUIDv5 for idempotent seed records
def demo_uuid(key: str) -> uuid.UUID:
    return uuid.uuid5(uuid.NAMESPACE_DNS, f"campusboard.demo.{key}")


# Typed specification for a demo user account in Supabase Auth and profiles
@dataclass(frozen=True)
class DemoUserSpec:
    key: str
    email: str
    full_name: str
    department: str
    batch: str
    bio: str
    role: str


# Four campus demo accounts: 1 Admin + 3 Students (CSE, EEE, BBA)
DEMO_USERS: tuple[DemoUserSpec, ...] = (
    DemoUserSpec(
        key="admin",
        email="admin@campusboard.edu",
        full_name="Dr. Nadia Rahman",
        department="Administration",
        batch="Faculty",
        bio="Student Affairs Coordinator & CampusBoard Community Admin.",
        role="admin",
    ),
    DemoUserSpec(
        key="cse",
        email="rafi.cse@campusboard.edu",
        full_name="Rafiul Islam",
        department="CSE",
        batch="Batch 2024",
        bio="CS junior building open-source tools, organizing hackathons, and tutoring DSA.",
        role="student",
    ),
    DemoUserSpec(
        key="eee",
        email="tanvir.eee@campusboard.edu",
        full_name="Tanvir Ahmed",
        department="EEE",
        batch="Batch 2023",
        bio="Robotics Club VP, embedded systems enthusiast, and circuit lab regular.",
        role="student",
    ),
    DemoUserSpec(
        key="bba",
        email="mehzabin.bba@campusboard.edu",
        full_name="Mehzabin Chowdhury",
        department="BBA",
        batch="Batch 2025",
        bio="Case competition finalist, Cultural Society member, and campus event organizer.",
        role="student",
    ),
)

# Seed posts covering both the Discussion Feed and Complain Board (including anonymous)
DEMO_POSTS: tuple[dict[str, object], ...] = (
    {
        "key": "post-welcome-pinned",
        "author_key": "admin",
        "board_type": "discussion",
        "title": "Welcome to CampusBoard — Spring Semester Community Guidelines",
        "body": (
            "Welcome everyone to the official CampusBoard community hub! Use the Feed for "
            "academic discussions, club updates, and study groups, and use the Complain Board "
            "to report campus facility or transport issues (anonymously if needed). Please keep "
            "conversations respectful—automated moderation is active across posts and chat."
        ),
        "category": "general",
        "department": "Administration",
        "is_anonymous": False,
        "is_solved": False,
        "is_pinned": True,
        "hours_ago": 72,
    },
    {
        "key": "post-cse-dsa-study-group",
        "author_key": "cse",
        "board_type": "discussion",
        "title": "CSE 220 Data Structures Midterm Prep — Shared Notes & Study Group",
        "body": (
            "Putting together a weekend review session for trees, heaps, and graph traversals "
            "before next week's midterm. Drop a reply if you want to join Saturday at 4 PM in "
            "Library Level 3 Study Room B. Everyone from CSE and EEE is welcome!"
        ),
        "category": "academic",
        "department": "CSE",
        "is_anonymous": False,
        "is_solved": True,
        "is_pinned": False,
        "hours_ago": 36,
    },
    {
        "key": "post-eee-robotics-demo",
        "author_key": "eee",
        "board_type": "discussion",
        "title": "Autonomous Line-Follower & Rover Demo at Engineering Plaza",
        "body": (
            "The Robotics Club is testing our new PID-tuned line follower and ROS2 rover this "
            "Thursday afternoon at Engineering Plaza. Stop by between classes if you want to "
            "try driving the rover or join the firmware and PCB sub-teams."
        ),
        "category": "campus_life",
        "department": "EEE",
        "is_anonymous": False,
        "is_solved": False,
        "is_pinned": False,
        "hours_ago": 20,
    },
    {
        "key": "post-bba-case-comp-teammates",
        "author_key": "bba",
        "board_type": "discussion",
        "title": "Looking for 1 Finance/Analytics Teammate for National BizCase 2026",
        "body": (
            "Our 3-person BBA team is entering the National Business Case Competition next month "
            "and we need one teammate comfortable with financial modeling or market sizing. "
            "Cross-department applicants (CSE/EEE) are also very welcome!"
        ),
        "category": "academic",
        "department": "BBA",
        "is_anonymous": False,
        "is_solved": False,
        "is_pinned": False,
        "hours_ago": 10,
    },
    {
        "key": "complaint-hostel-wifi-anon",
        "author_key": "cse",
        "board_type": "complaint",
        "title": "North Hall 4th Floor Wi-Fi Drops Every Evening After 8 PM",
        "body": (
            "For the past five days, the Wi-Fi access point near rooms 401-418 in North Hall "
            "keeps disconnecting between 8 PM and midnight, making it hard to submit online "
            "lab assignments or join project calls. Could Campus IT inspect the router?"
        ),
        "category": "it",
        "department": "CSE",
        "is_anonymous": True,
        "is_solved": False,
        "is_pinned": False,
        "hours_ago": 18,
    },
    {
        "key": "complaint-bus-schedule-solved",
        "author_key": "bba",
        "board_type": "complaint",
        "title": "Route 3 Evening Shuttle Leaves 10 Minutes Early on Lab Days",
        "body": (
            "Students finishing 5:00 PM classes in the Business Building have been missing the "
            "5:15 PM Route 3 shuttle because it departs closer to 5:05 PM when seats fill up. "
            "Requesting transport office to hold departure until 5:15 PM or add a second bus."
        ),
        "category": "transport",
        "department": "BBA",
        "is_anonymous": False,
        "is_solved": True,
        "is_pinned": False,
        "hours_ago": 48,
    },
    {
        "key": "complaint-eee-lab-projector",
        "author_key": "eee",
        "board_type": "complaint",
        "title": "Circuit Lab Room 304 Projector Flickers & HDMI Port Is Loose",
        "body": (
            "During morning lab briefings in Room 304, the overhead projector cuts out every few "
            "minutes whenever the HDMI cable moves. Replacing the cable or wall adapter would save "
            "a lot of lab time for all sections."
        ),
        "category": "academic",
        "department": "EEE",
        "is_anonymous": False,
        "is_solved": False,
        "is_pinned": False,
        "hours_ago": 6,
    },
)

# Seed comments including 1-level nested replies across posts and complaints
DEMO_COMMENTS: tuple[dict[str, object], ...] = (
    {
        "key": "comment-dsa-1",
        "post_key": "post-cse-dsa-study-group",
        "author_key": "eee",
        "parent_key": None,
        "body": "Count me in! Graph shortest-path problems have been tripping me up all week.",
        "hours_ago": 32,
    },
    {
        "key": "comment-dsa-1-reply",
        "post_key": "post-cse-dsa-study-group",
        "author_key": "cse",
        "parent_key": "comment-dsa-1",
        "body": "Awesome, we will walk through Dijkstra and BFS/DFS templates step by step.",
        "hours_ago": 30,
    },
    {
        "key": "comment-wifi-admin",
        "post_key": "complaint-hostel-wifi-anon",
        "author_key": "admin",
        "parent_key": None,
        "body": (
            "Logged with Campus IT (Ticket #IT-412). Technicians are scheduled to inspect "
            "the 4th-floor access point tomorrow morning."
        ),
        "hours_ago": 14,
    },
    {
        "key": "comment-bus-admin",
        "post_key": "complaint-bus-schedule-solved",
        "author_key": "admin",
        "parent_key": None,
        "body": (
            "Update: Transport Office confirmed Route 3 now holds strictly until 5:15 PM "
            "and added an overflow shuttle on Tuesdays and Thursdays."
        ),
        "hours_ago": 40,
    },
    {
        "key": "comment-bus-bba-reply",
        "post_key": "complaint-bus-schedule-solved",
        "author_key": "bba",
        "parent_key": "comment-bus-admin",
        "body": "Thank you! Caught the 5:15 PM shuttle smoothly yesterday—marking this solved.",
        "hours_ago": 38,
    },
    {
        "key": "comment-case-cse",
        "post_key": "post-bba-case-comp-teammates",
        "author_key": "cse",
        "parent_key": None,
        "body": "I can help with data analysis and Python forecasting if you are still looking!",
        "hours_ago": 8,
    },
)

# Seed votes (post_key, voter_key, value)
DEMO_VOTES: tuple[tuple[str, str, int], ...] = (
    ("post-welcome-pinned", "cse", 1),
    ("post-welcome-pinned", "eee", 1),
    ("post-welcome-pinned", "bba", 1),
    ("post-cse-dsa-study-group", "eee", 1),
    ("post-cse-dsa-study-group", "bba", 1),
    ("post-cse-dsa-study-group", "admin", 1),
    ("post-eee-robotics-demo", "cse", 1),
    ("post-eee-robotics-demo", "bba", 1),
    ("post-bba-case-comp-teammates", "cse", 1),
    ("complaint-hostel-wifi-anon", "eee", 1),
    ("complaint-hostel-wifi-anon", "bba", 1),
    ("complaint-bus-schedule-solved", "cse", 1),
    ("complaint-bus-schedule-solved", "eee", 1),
    ("complaint-eee-lab-projector", "cse", 1),
)
