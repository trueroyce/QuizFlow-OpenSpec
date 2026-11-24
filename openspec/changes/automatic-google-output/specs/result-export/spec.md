## ADDED Requirements

### Requirement: Automatically create eligible Google completion copies
The system SHALL attempt verified Google completion export after the end transaction commits for native Google speed rounds, and after publication for correctness rounds (FR-M07-04, DEC-010).

#### Scenario: Native speed activity ends
- **WHEN** the teacher ends an ACTIVE native Google round
- **THEN** the round commits ENDED before cloud work and the system automatically exports using the saved output folder
- **AND** repeated requests reuse the same completion operation

#### Scenario: Correctness activity is not published
- **WHEN** the teacher ends a correctness round
- **THEN** no completion copy is automatically created until the teacher publishes final decisions

#### Scenario: Cloud access fails
- **WHEN** automatic completion export fails or has an uncertain response
- **THEN** accepted answers and ENDED state remain committed
- **AND** the teacher can retry or recheck without blindly duplicating a copy

### Requirement: Make output location explicit
The system SHALL provide a saved output folder link and a named verified completion link for native Google activities, and distinguish local workbook outputs.

#### Scenario: Teacher finds the completed spreadsheet
- **WHEN** a completion operation has verified readback
- **THEN** the teacher sees its activity-identifying name, direct sheet link and output folder link

#### Scenario: Local source activity ends
- **WHEN** the activity has a local Excel or example source
- **THEN** the UI explains that the workbook is downloaded locally and does not automatically appear in Google Drive
