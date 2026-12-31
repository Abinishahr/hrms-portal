from django.core.management.base import BaseCommand
from api.models import Page
D = {
"stats": [
 ["Total Tasks","74","7% overall completion","Verified"],["Completed Tasks","5","6.8% of 74 tasks","#1e8763"],
 ["In Progress Tasks","4","Active execution","#617d9c"],["Pending Tasks","48","12 Not Started · 1 Blocked","#d99a36"],
 ["Awaiting Client Response","4","Pavithra (2) · Reji (2)","hourglass"],["High Priority Tasks","5","62 Medium · 2 Low open","High"],
 ["Upcoming Events","4","Dec 2026 Weddings","calendar-check"],["Recruitment Progress","20%","2 of 10 HR tasks done","user-plus"]],
"status": [["Pending",48,"#d99a36"],["Not Started",12,"#7b8290"],["Completed",5,"#1e8763"],["In Progress",4,"#617d9c"],["Awaiting Client",4,"#252b3b"],["Blocked",1,"#d65757"]],
"departments": [["Clients",25,4],["Contest",11,0],["HR",10,20],["High Click",7,14],["Zero APMS",5,0],["Finance",5,0],["Events",4,0],["Operations",4,25],["Vendor",3,0]],
"tasks": [["T030","New Employee Joining","Confirm joining date (~7 Dec 2026)","Pending"],["T034","Christian Wedding","Event coordination – 5 Dec 2026","Pending"],["T056","Reji","Balance payment","Awaiting Client"],["T057","Reji","Album photo selection","Awaiting Client"],["T066","Photographer DK","Verify outstanding amount (₹10,000)","Pending"]],
"people": [["Sugirtha K","Graphic Designer · 3 tasks","2.7","3.0"],["Haridoss D","Web Developer Intern · 5 tasks","2.6","3.0"],["Lokesh K","Web Developer Intern · 3 tasks","2.3","2.5"],["Deenadhayalan R","Web Developer Intern · 2 tasks","1.3","1.5"],["Padmashree B","Admin · 5 tasks","1.2","1.5"]],
"events": [["Christian Wedding (T034)","5 Dec"],["Christian Wedding (T035)","26 Dec"],["Christian Wedding (T036)","27 Dec"],["Christian Wedding (T037)","28 Dec"]],
"followups": [["Pavithra — Requirements (T039)","Awaiting"],["Pavithra — Time & Location (T040)","Awaiting"],["Reji — Balance Payment (T056)","High"],["Reji — Photo Selection (T057)","High"]],
"recruitment": [["Video Editor","Poster Published"],["Graphic Designer","Poster Published"],["New Employee Joining","~7 Dec (TBC)"]],
}
W, WD = "Web Developer Intern", "Web Development"
EMPLOYEES = [
 ["Padmashree B","Admin","Administration",5,"1.2","1.5"],["Lokesh K",W,WD,3,"2.3","2.5"],["Haridoss D",W,WD,5,"2.6","3.0"],
 ["Deenadhayalan R",W,WD,2,"1.3","1.5"],["Sugirtha K","Graphic Designer","Design",3,"2.7","3.0"]]
TASKS = """@Zero APMS|Zero APMS
Website;N
Instagram;N
Package Preparation;N
Vendor Identification;N
Supply Chain Setup;N
@High Click|High Click Studio
Package preparation;C
Portfolio analysis;I
Package details confirmation;P;M;Padma
Select suitable photos & videos;P
Prepare captions;P
Content approval;P
Upload & publish on Instagram;P
@Contest|Contest Planning
Contest poster;P
Contest announcement content;P
Contest rules;P
Script;P
Voice-over;P
Face video;P
Instagram collaboration;P
Registration process;P
Shoot planning;P
Poll / voting;P
Winner announcement;P
@HR|Video Editor Hiring
Hiring poster published;C
Receive applications;I
Shortlist, interview, editing skill test, selection & joining;N
@HR|Graphic Designer Hiring
Hiring poster published;C
Receive applications;I
Shortlist, interview, design skill test, selection & joining;N
@HR|New Employee Joining
Confirm joining date;P;H
Collect documents;P
Prepare joining formalities;P
Complete onboarding;N
@Events|Christian Wedding
Event coordination – 5 Dec 2026;P;H;;5 Dec 2026
Event coordination – 26 Dec 2026;P;M;;26 Dec 2026
Event coordination – 27 Dec 2026;P;M;;27 Dec 2026
Event coordination – 28 Dec 2026;P;M;;28 Dec 2026
@Clients|Pavithra
Initial conversation (Engagement);C
Receive client requirements;A
Event time & location;A
@Clients|Jayshree
Client conversation (Birthday);P
Collect requirements, date, time & location;P
@Clients|Kanimozhi
Contact client (Album Correction);P
Collect album correction details;P
@Clients|Thirunavukarasu
Speak with photographer;P
Confirm photographer availability;P
Collect time & location;P
Add photographer to relevant group;P
@Clients|Sathish
Album design;P
Album printing;P
Video editing;P
Pendrive recovery;P
@Clients|Nandhini
Frame preparation;P
Album design;P
Album printing;P
@Clients|Reji
Balance payment;A;H
Album photo selection;A;H
Album design;B
Album printing;P
Video editing;P
@Clients|Nivedita
Verify exact paid amount (accounts / receipt);P
Update correct amount in client records;P
@Vendor|Digital LED Vendors
Vendor search & contact;P
Collect & compare quotations;N
Management approval & finalise vendor;N
@Finance|Photographer DK
Verify outstanding amount;P;H
Check next-event settlement;P
Record adjustment in accounts;P
Establish monthly payment-based settlement;P
Maintain monthly settlement records;P
@Operations|Office Interior
Office interior work;I
@Operations|Pinterest Account
Create Pinterest account;N;L
Complete profile setup;N;L
@Operations|Laptop / Mac Details
Laptop / Mac details shared in group;C;L"""
STATUS = {"N": "Not Started", "C": "Completed", "I": "In Progress", "P": "Pending", "A": "Awaiting Client", "B": "Blocked"}
def tasks():
    rows = []
    for line in TASKS.splitlines():
        if line[0] == "@":
            category, project = line[1:].split("|")
            continue
        work, s, p, who, due = (line.split(";") + ["", "", ""])[:5]
        rows.append([category, project, work, STATUS[s], {"H": "High", "L": "Low"}.get(p, "Medium"), who, due])
    return rows

REF = "Client card in workbook references T061/T062 (assigned to Nivedita in Master Tracker). Preserving Master Tracker as primary source."
CLIENTS = [
 ["Pavithra","Engagement","Initial conversation completed · Awaiting requirements & event time/location","Not Provided",""],
 ["Jayshree","Birthday","Client side location, timing & advance pending","Advance Pending",""],
 ["Kanimozhi","Album Correction","Client contact & correction details pending","Not Provided",""],
 ["Thirunavukarasu","Photographer Coordination","Photographer coordination pending","Not Provided",""],
 ["Sathish","Album · Video · Pendrive Recovery","4 deliverables pending","Not Provided",""],
 ["Nandhini","Frame · Album","3 deliverables pending","Not Provided",""],
 ["Reji","Album · Video · Balance Payment","Waiting on client: balance payment & album photo selection","Balance Payment Pending (High Priority)",""],
 ["Nivedita","Payment Verification & Records","Verify exact paid amount using accounts / receipt","Verification Pending",""],
 ["Pradeep","Christian Wedding, Traditional & Anniversary","Indoor shoot plan, location, time & photographer coordination","Not Provided",REF],
 ["Bharathi","Engagement","Location, time & photographer coordination pending","Not Provided",REF]]

P = "Padmashree B"
EVALS = [[P, t, r, d, "Original Excel"] for t, r, d in [
 ("Weekly/overall reports","0","November weekly report processed not submitted to HR"),
 ("Quotation & invoice report","3","Prepared quotation and invoice"),
 ("Client management entries","2","Entries updated in Studio Vibes client management / abi assisted the HC client reports"),
 ("Excle update","1","Updating excel sheets in system processing"),
 ("Payment/advance entries","1","Payment and advance entries recorded"),
 ("GST","0","GST sir said and teached me")]]
NOTES = {P: ["Performance is satisfactory in quotation and invoice preparation. Client management entries, Excel updates, and payment and advance entries are at a basic level, so accuracy and speed need to improve. The November weekly report has not been submitted to HR, and there is no independent knowledge of GST yet. Before the next review, the report submission timeline, Excel practice, and basic GST training should be completed.",
 "Satisfactory quotation and invoice preparation.", "November weekly report not submitted to HR; GST training & Excel practice required."]}

class Command(BaseCommand):
    def handle(self, *args, **options):
        Page.objects.get_or_create(key="overview", defaults={"data": D})
        Page.objects.get_or_create(key="employees", defaults={"data": {"rows": EMPLOYEES}})
        Page.objects.get_or_create(key="tasks", defaults={"data": {"rows": tasks()}})
        Page.objects.get_or_create(key="clients", defaults={"data": {"rows": CLIENTS}})
        for key, data in [("performance", {"rows": EVALS, "notes": NOTES}), ("calendar", {})]:
            Page.objects.get_or_create(key=key, defaults={"data": data})
        for key, data in [("contest", {"values": [""] * 7}), ("vendors", {"rows": []}), ("finance", {"rows": []}),
                          ("settings", {"values": ["Studio Vibes & High Click Studio", "Abinisha", "", "Nov–Dec 2026", True, True, True]})]:
            Page.objects.get_or_create(key=key, defaults={"data": data})
        for key in ("collab", "content"):
            Page.objects.get_or_create(key=key, defaults={"data": {"rows": []}})
        # The Recruitment page was removed: drop its data and the tracker rows it created
        tracker = Page.objects.get(key="tasks")
        for t in tracker.data["rows"]:
            if len(t) > 7 and t[7].split(":")[0] in ("candidate", "position"):
                t[3], t[7] = "Deleted", ""
        tracker.save()
        Page.objects.filter(key="recruitment").delete()
        # Link everything entered so far to the Master Task Tracker (safe to run again)
        for key in ("clients", "vendors", "collab", "content"):
            Page.objects.get(key=key).save()
        Page.objects.filter(key="workflows").delete()  # Process Workflows page was removed
