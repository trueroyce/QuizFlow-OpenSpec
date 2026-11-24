## ADDED Requirements

### Requirement: Projection retains joining details while active
The system SHALL display the classroom code, QR and join link in the projection header during WAITING and ACTIVE, independently of question selection or disclosure settings (FR-M01-07, FR-M05-01, QF-B04).

#### Scenario: Questions are projected after start
- **WHEN** an activity is ACTIVE and questions are visible
- **THEN** the projection also shows the join QR, clickable join link and classroom code
- **AND** no group password or hidden student answer is added to the display

#### Scenario: A later round starts
- **WHEN** the projection follows the next released round
- **THEN** the joining details retain the classroom code rather than a private round code

#### Scenario: LAN is unavailable
- **WHEN** no reachable join URL is configured
- **THEN** the classroom code and reason remain visible and no fabricated QR or link appears

#### Scenario: Activity ends
- **WHEN** the latest released round is ENDED
- **THEN** the projection stops displaying a new-member joining invitation
