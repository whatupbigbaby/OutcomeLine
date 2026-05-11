import { OPERATIONAL_KPI_DEFINITIONS } from '@value-trak/types';
import type {
  BeneficiaryType,
  Kpi,
  QuantificationType,
  SuggestedKpi,
  ValueCategory,
  ValueImpactType,
  ValueSubType,
  ValueTemplate,
} from '@value-trak/types';

type ParsedSubtype = { name: string; templates: string[] };
type ParsedCategory = {
  name: string;
  description: string;
  colorToken: string;
  functionalScope: string;
  industryScope: string;
  subtypes: ParsedSubtype[];
};

const taxonomySource = String.raw`
# Operational Efficiency | Less manual effort, smoother handoffs, and faster operational follow-through. | #0f8f84 | operations | enterprise
## Manual Effort Reduction
- Reduced manual coordination effort
- Reduced time spent chasing updates
- Reduced duplicate administrative work
- Reduced manual status reconciliation
- Reduced effort required to compile operational information
## Workflow Friction Reduction
 - Reduced handoffs between teams
- Improved flow across operational steps
- Reduced bottlenecks in routine work
- Simplified operational workflow execution
- Reduced unnecessary process steps
## Faster Operational Response
- Faster response to operational issues
- Reduced delay in issue triage
- Improved response coordination across teams
- Faster escalation handling
- Improved speed of operational follow-through

# Time Savings and Cycle Time | Shorter turnaround, faster planning cycles, and earlier issue identification. | #3d7cbd | operations | aerospace_manufacturing
## Turnaround Time Reduction
- Reduced aircraft turnaround delays
- Reduced maintenance cycle delays
- Shortened time to complete support actions
- Improved speed of service fulfillment
- Reduced time to close operational blockers
## Planning Cycle Improvement
- Reduced planning cycle time
- Faster identification of material gaps
- Faster readiness assessment for scheduled work
- Reduced lead time for planning decisions
- Improved speed of schedule adjustment
## Faster Issue Identification
- Faster identification of shortages
- Faster detection of service blockers
- Faster recognition of supplier delays
- Earlier warning of blocked in-process production work
- Faster identification of at-risk commitments

# Supply Chain Performance | Supplier visibility, lead-time control, vendor coordination, and supply resilience. | #4e8f3f | supply_chain | aerospace_manufacturing
## Supplier Visibility
- Supplier shortage risk surfaced before line impact
- Improved awareness of supplier performance risk
- Earlier identification of inbound material issues
- Better visibility into vendor commitments
- Reduced uncertainty around supplier status
## Lead Time Improvement
- Reduced supplier lead-time delays
- Improved predictability of inbound supply timing
- Reduced disruption from long-lead parts
- Faster response to supply timing changes
- Improved lead-time management for critical materials
## Vendor Coordination
- Improved vendor coordination for urgent needs
- Reduced lag in supplier communication
- Improved responsiveness from critical suppliers
- Better coordination around service-driven part demand
- Reduced friction in vendor follow-up
## Supply Chain Resilience
- Improved ability to respond to supply disruptions
- Reduced operational exposure to supplier issues
- Improved contingency visibility for constrained parts
- Better prioritization during supply shortages
- Stronger resilience for critical materials planning

# Inventory and Spare Parts Optimization | Critical part readiness, stockout prevention, inventory visibility, and replenishment alignment. | #c69425 | mro | aerospace_mro
## Spare Parts Availability
- Improved availability of critical spare parts
- Earlier identification of parts shortages
- Reduced risk of delay due to missing parts
- Better readiness of high-priority support inventory
- Improved supportability through better parts visibility
## Stockout Reduction
- Reduced stockout risk for critical parts
- Improved monitoring of low-stock conditions
- Better prevention of service-impacting shortages
- Reduced emergency sourcing pressure
- Improved inventory coverage for high-value items
## Inventory Visibility
- Spare parts location risk surfaced before service delay
- Better visibility into inventory movement
- Reduced time spent locating critical materials
- Improved traceability of spare parts across sites
- More reliable understanding of on-hand inventory
## Forecasting and Replenishment
- Improved replenishment planning accuracy
- Better anticipation of spare parts demand
- Improved inventory planning for service needs
- Reduced reactive replenishment activity
- Stronger alignment between usage patterns and stock levels

# Manufacturing Performance | Throughput, downtime, WIP awareness, yield, and quality support. | #5967d8 | manufacturing | aerospace_manufacturing
## Throughput Improvement
- Improved production throughput visibility
- Reduced operational delay on the shop floor
- Improved flow through critical manufacturing steps
- Reduced disruption caused by missing materials
- Better prioritization of production constraints
## Downtime Reduction
- Reduced operational downtime risk
- Faster identification of equipment issues
- Improved readiness for maintenance intervention
- Better visibility into recurring production interruptions
- Improved ability to act before disruption worsens
## Work-in-Progress Visibility
- Blocked in-process production work surfaced before schedule risk
- Better awareness of stalled or delayed work
- Reduced uncertainty in manufacturing progress tracking
- Improved traceability of work across production stages
- Faster identification of production bottlenecks
## Yield and Quality Support
- Recurring quality blockers surfaced before rework delay
- Better ability to identify defect patterns
- Reduced rework risk through earlier issue detection
- Improved quality response coordination
- Stronger support for process quality improvement

# Field Service and MRO Support | Aircraft-on-ground response, first-time fix readiness, maintenance turnaround, and field coordination. | #2f7d99 | mro | aerospace_mro
## Aircraft-on-Ground Response Support
- Improved response readiness for aircraft-on-ground cases
- Faster identification of support constraints for urgent repairs
- Better coordination of parts and service actions during AOG events
- Reduced delay risk for urgent maintenance support
- Return-to-service blockers surfaced before recovery stalls
## First-Time Fix Enablement
- Improved support for first-time fix success
- Better access to required service information
- Reduced rework caused by incomplete support readiness
- Improved coordination of materials and information for field work
- Better preparation for successful service execution
## Maintenance Turnaround Support
- Improved maintenance turnaround coordination
- Reduced delay caused by missing readiness information
- Better visibility into maintenance blockers
- Improved prioritization of urgent support needs
- Faster recovery from service interruptions
## Field Service Coordination
- Improved coordination between field teams and support functions
- Reduced time spent resolving service handoff issues
- Better visibility into service request status
- Improved readiness for remote or distributed support needs
- Reduced friction across service support workflows

# Customer Support Effectiveness | Escalation control, response speed, case visibility, and better service experience. | #a5527d | customer_support | aerospace_service
## Escalation Reduction
- Reduced avoidable service escalations
- Improved handling of support issues before escalation
- Better visibility into recurring escalation drivers
- Faster response to customer-impacting blockers
- Reduced uncertainty during support case resolution
## Response Time Improvement
- Improved support responsiveness
- Reduced waiting time for support action
- Faster triage of incoming support issues
- Reduced lag in addressing customer-impacting problems
- Better prioritization of urgent support cases
## Case Visibility
- Customer support blockers surfaced before escalation aging
- Better awareness of case aging and stalled issues
- Reduced time spent gathering support status
- Improved clarity into support workflow progress
- Better coordination around open support issues
## Service Experience Improvement
- Improved customer confidence in support responsiveness
- More consistent support experience
- Better transparency into service progress
- Improved communication around issue resolution
- Reduced friction in customer-facing support processes

# Visibility and Traceability | End-to-end visibility, traceability, and transparent status across operational handoffs. | #31755f | operations | aerospace_manufacturing
## End-to-End Visibility
- Improved end-to-end operational visibility
- Better line of sight across process stages
- Reduced blind spots in cross-functional workflows
- Better visibility into status across teams
- Improved ability to spot issues before they escalate
## Asset / Material Traceability
- Improved traceability of critical assets and materials
- Better ability to locate high-value items
- Improved chain-of-custody visibility
- Reduced uncertainty around item location and state
- Stronger tracking across operational handoffs
## Status Transparency
- Improved transparency into work status
- Reduced time spent requesting updates
- Better visibility into delays and blockers
- Improved confidence in current-state information
- Stronger operational awareness for leadership and teams

# Decision Support and Planning | Faster decisions, more accurate planning, and better awareness of scenario impacts. | #6f65c8 | planning | enterprise
## Faster Decision-Making
- Improved speed of operational decision-making
- Reduced time needed to gather decision inputs
- Better visibility for prioritization decisions
- Faster recognition of emerging issues
- Improved confidence in day-to-day decisions
## Planning Accuracy
- Improved planning accuracy
- Better alignment between demand and readiness
- Reduced risk of planning based on stale information
- Improved forecast-driven coordination
- Better prioritization using more reliable inputs
## Scenario Awareness
- Improved awareness of alternative response options
- Better understanding of likely operational impacts
- Improved readiness for changing demand conditions
- Stronger ability to anticipate downstream effects
- Better support for proactive planning

# Cost Optimization | Avoided waste, inventory cost control, and lower service cost exposure. | #5f8d4f | cost_optimization | enterprise
## Avoided Operational Waste
- Reduced waste from reactive work
- Reduced effort lost to rework and re-coordination
- Lower operational drag from missing information
- Better use of existing labor capacity
- Reduced unnecessary expediting activity
## Inventory Cost Optimization
- Improved balance between availability and carrying cost
- Reduced excess inventory risk
- Better targeting of stock where it matters most
- Lower emergency procurement pressure
- Better support for cost-aware replenishment decisions
## Service Cost Avoidance
- Reduced cost exposure from service delays
- Lower disruption cost from avoidable blockers
- Better support for timely service execution
- Reduced unnecessary repeat effort in support delivery
- Improved cost control through earlier issue detection

# Risk Reduction and Resilience | Lower operational risk, stronger supply risk response, and service continuity under strain. | #c4513d | risk_reduction | aerospace_manufacturing
## Operational Risk Reduction
- Reduced risk of operational disruption
- Improved awareness of emerging operational risks
- Reduced exposure to preventable delays
- Stronger control over critical dependencies
- Improved resilience in high-priority workflows
## Supply Risk Reduction
- Reduced risk from supplier instability
- Improved early warning of supply issues
- Better prioritization of constrained materials
- Stronger response to part availability risk
- Improved resilience for critical support inventory
## Service Continuity
- Improved continuity of customer and service support
- Reduced risk of prolonged support interruption
- Better ability to maintain service performance under strain
- Improved response readiness during disruption
- Stronger support continuity for urgent operational needs

# Quality and Compliance | Compliance readiness, quality visibility, and consistent process adherence. | #6d7f2a | quality_compliance | aerospace_manufacturing
## Compliance Readiness
- Improved compliance readiness
- Better access to traceable operational records
- Reduced effort required for audit support
- Improved confidence in process adherence
- Stronger visibility into required controls
## Quality Visibility
- Recurring quality blockers surfaced before rework delay
- Faster detection of nonconformance patterns
- Better support for corrective action prioritization
- Reduced delay in identifying quality-related blockers
- Improved coordination around quality response
## Process Adherence
- Improved consistency in process execution
- Reduced variation in operational practice
- Better support for standard work adherence
- Improved control over critical process steps
- Stronger governance of repeatable workflows

# Workforce Productivity and Experience | Planner productivity, smoother daily work, and better cross-team collaboration. | #8b6db5 | workforce_productivity | enterprise
## Productivity Improvement
- Improved productivity for planners and coordinators
- Reduced administrative burden on operational teams
- More time available for higher-value work
- Reduced effort spent on low-value status gathering
- Better focus on exception handling and decision-making
## Frustration Reduction
- Reduced day-to-day operational frustration
- Improved ease of finding required information
- Reduced manual chasing across teams and systems
- Better support for smoother daily work
- More reliable access to critical operational data
## Cross-Team Collaboration
- Improved collaboration across operational teams
- Better shared understanding of status and blockers
- Reduced misalignment across planning and execution groups
- Improved coordination between support functions
- Better visibility for joint problem-solving

# Standardization and Process Consistency | Standard work, cleaner operational data definitions, and governance support. | #4c7f8f | standardization | enterprise
## Standard Work
- Improved consistency in how work is performed
- Reduced reliance on informal workarounds
- Better support for repeatable operational execution
- Improved control over key workflow steps
- Reduced variation across teams or locations
## Data Standardization
- Improved consistency in operational data usage
- Reduced confusion caused by inconsistent definitions
- Better comparability across teams or systems
- Improved trust in shared operational metrics
- Stronger foundation for enterprise reporting
## Governance Support
- Improved governance of operational processes
- Better visibility into process adherence
- Improved control of required workflow checkpoints
- Reduced ambiguity in ownership and execution
- Stronger support for enterprise operating discipline

# Data Quality and Information Reliability | Timely, reliable, unified information for shared operational decisions. | #517da3 | data_quality | enterprise
## Timeliness of Information
- Improved timeliness of operational information
- Reduced lag in status visibility
- Better access to current-state data
- Improved ability to act on more recent information
- Reduced decisions made on stale updates
## Accuracy and Reliability
- Improved reliability of operational data
- Reduced confusion caused by conflicting information
- Better confidence in status and planning inputs
- Improved trust in source data used for decisions
- Reduced effort spent validating information manually
## Single Source of Truth
- Improved access to a more unified operational view
- Reduced fragmentation across systems and reports
- Better alignment around current operational status
- Reduced time spent reconciling multiple sources
- Stronger foundation for shared decision-making

# Manufacturing Operations Execution | Shop-floor flow, schedule adherence, constraints, labor coordination, material and asset readiness, and output reliability. | #515bb8 | manufacturing | aerospace_manufacturing
## Production Flow Improvement
- Improved production flow across critical work centers
- Reduced disruption to in-process manufacturing work
- Improved continuity of production execution
- Better flow through constrained manufacturing steps
- Reduced operational drag during production execution
## Schedule Adherence
- Improved adherence to the production schedule
- Reduced risk of missed production commitments
- Better visibility into schedule-impacting issues
- Improved ability to keep builds on plan
- Reduced schedule slippage during execution
## Bottleneck Reduction
- Faster identification of production bottlenecks
- Reduced constraint impact at critical operations
- Improved response to line or cell bottlenecks
- Better prioritization of bottleneck resolution
- Reduced throughput loss caused by constrained resources
## Labor Productivity and Coordination
- Improved labor productivity on the shop floor
- Reduced time lost to coordination friction
- Better alignment of labor to production priorities
- Improved workforce effectiveness during execution
- Reduced wasted effort caused by poor operational visibility
## Material Readiness for Production
- Improved material readiness for scheduled production
- Reduced disruption caused by missing production materials
- Earlier visibility into material gaps affecting builds
- Better coordination of materials to the point of use
- Improved production continuity through better material readiness
## Tooling and Asset Readiness
- Improved readiness of production tooling and equipment
- Reduced delay caused by unavailable tooling
- Better visibility into asset constraints affecting production
- Improved coordination of critical manufacturing assets
- Reduced interruption caused by tooling or equipment readiness issues
## Setup and Changeover Efficiency
- Reduced setup and changeover disruption
- Improved speed of transitioning between production runs
- Reduced lost time during equipment or line changeovers
- Improved readiness for new production configurations
- Better coordination of setup-dependent operations
## Work-in-Progress Control
- Blocked production work surfaced before flow risk
- Better control of stalled or aging WIP
- Reduced uncertainty around build status
- Faster identification of blocked in-process work
- Improved prioritization of in-flight production work
## Completion Rate and Output Reliability
- Improved reliability of production completion performance
- Increased confidence in planned output delivery
- Reduced variability in completed production output
- Better alignment between planned and completed work
- Improved consistency of execution against production targets

# Production Completion and Delivery Readiness | Final build completion, inspection, documentation, release readiness, rework closure, and delivery commitment support. | #b64f45 | manufacturing | aerospace_manufacturing
## Build Completion Readiness
- Improved readiness to complete builds on schedule
- Reduced delay in final build completion
- Better visibility into open items preventing completion
- Faster closure of remaining completion blockers
- Improved confidence in build completion timing
## Inspection and Acceptance Readiness
- Improved readiness for inspection and acceptance activities
- Reduced delay caused by incomplete inspection preparation
- Better visibility into quality gates affecting completion
- Faster closure of inspection-related blockers
- Certification readiness surfaced before release risk
## Documentation and Record Completion
- Improved completeness of required production documentation
- Reduced delay caused by missing closeout records
- Faster preparation of completion-ready documentation
- Better control of records needed for product release
- Improved traceability at final completion
## Release-to-Next-Step Readiness
- Improved readiness to release completed work downstream
- Reduced delay moving completed work to the next stage
- Better visibility into completion-to-release blockers
- Faster transition from finished work to delivery or installation
- Improved continuity at the handoff from production completion
## Nonconformance / Rework Closure
- Faster closure of nonconformance items impacting completion
- Reduced completion delay caused by open rework actions
- Better visibility into unresolved quality blockers
- Improved prioritization of closure work needed for completion
- Reduced drag on completion caused by unresolved defects
## Delivery Commitment Support
- Improved support for on-time delivery commitments
- Reduced risk of missing delivery dates due to completion gaps
- Better visibility into late-stage completion risk
- Improved coordination to protect customer delivery timelines
- Stronger confidence in final completion and release timing

# Manufacturing Engineering Effectiveness | Routings, work instructions, engineering response, methods, tooling, change incorporation, yield improvement, and production standards. | #7d6fb2 | engineering | aerospace_manufacturing
## Process Definition and Routing Quality
- Improved clarity and reliability of manufacturing process definitions
- Better alignment of routings to actual production needs
- Reduced execution friction caused by unclear process steps
- Improved confidence in how work should be performed
- Stronger production support through better process definition
## Work Instruction Quality
- Improved quality and usability of work instructions
- Reduced confusion at the point of execution
- Better support for consistent production execution
- Reduced variation caused by incomplete instruction clarity
- Improved readiness for operators to perform work correctly
## Engineering Response to Production Issues
- Faster manufacturing engineering response to shop-floor issues
- Reduced production delay while awaiting engineering support
- Improved prioritization of engineering support for execution blockers
- Better coordination between production and manufacturing engineering
- Reduced disruption caused by slow engineering resolution
## Process Optimization
- Improved efficiency of manufacturing methods
- Reduced waste in how production work is performed
- Improved manufacturability of production processes
- Better support for streamlined process execution
- Reduced operational burden through process refinement
## Tooling, Fixture, and Method Readiness
- Improved readiness of engineered tooling and fixtures
- Reduced delay caused by incomplete manufacturing methods support
- Better support for efficient production execution through engineered solutions
- Improved availability of production-ready methods and tools
- Reduced disruption caused by late engineering readiness
## Change Incorporation and Engineering Release
- Faster incorporation of manufacturing engineering changes
- Reduced lag between engineering updates and shop-floor use
- Improved control of manufacturing-impacting changes
- Better visibility into pending engineering changes affecting execution
- Reduced confusion caused by delayed or inconsistent engineering release
## Yield and Rework Improvement Support
- Improved manufacturing engineering support for yield improvement
- Better identification of process-driven rework causes
- Reduced recurring process inefficiencies affecting quality
- Improved engineering prioritization of repeat execution issues
- Stronger support for first-pass success in production
## Standardization Across Production
- Improved consistency of manufacturing methods across work centers
- Reduced variation in production execution approaches
- Better support for standard process adoption
- Improved comparability across lines, cells, or sites
- Stronger operational discipline through manufacturing engineering standards

# Service Engineering Effectiveness | Technical disposition, repair guidance, service documentation, field issue resolution, maintainability, reliability, urgent AOG support, and alternate supportability. | #4d8c9f | service_engineering | aerospace_mro
## Technical Disposition Speed
- Faster engineering disposition of service issues
- Reduced delay while awaiting technical resolution guidance
- Improved turnaround of engineering support for field problems
- Better responsiveness to service-driven engineering needs
- Reduced service interruption caused by slow technical disposition
## Repair Scheme / Repair Instruction Support
- Improved availability of repair guidance for service events
- Faster readiness of approved repair instructions
- Reduced disruption caused by missing engineering repair support
- Better support for timely repair execution
- Improved service continuity through stronger repair engineering readiness
## Service Documentation Quality
- Improved clarity and usability of service documentation
- Reduced ambiguity in maintenance and repair guidance
- Better support for consistent service execution
- Improved confidence in field-facing engineering instructions
- Reduced service friction caused by incomplete documentation
## Field Issue Resolution Support
- Improved engineering support for field issue resolution
- Faster coordination between service teams and engineering
- Reduced delay in resolving complex technical service problems
- Better support for urgent maintenance decision-making
- Improved responsiveness to in-service technical events
## Maintainability Improvement
- Improved maintainability of supported products
- Reduced effort required to perform service actions
- Better engineering support for easier maintenance execution
- Improved serviceability through better design or repair guidance
- Reduced maintenance burden through engineering improvements
## Reliability and Recurrence Reduction
- Improved identification of recurring service issue patterns
- Better engineering response to repeat failure modes
- Reduced exposure to repeat service disruptions
- Improved prioritization of long-term corrective actions
- Stronger support for service reliability improvement
## AOG / Urgent Service Engineering Support
- Improved service engineering support for urgent aircraft return-to-service needs
- Faster technical support during aircraft-on-ground events
- Reduced engineering-related delay in urgent service cases
- Better coordination of engineering actions for high-priority service disruptions
- Improved readiness to support critical field recovery events
## Parts Substitution / Alternate Supportability
- Improved engineering support for approved alternates and substitutions
- Reduced delay when original parts are unavailable
- Better support for service continuity under material constraints
- Improved flexibility in resolving parts-driven service blockers
- Reduced support disruption through stronger alternate-path engineering support
`;

type KpiSeed = {
  name: string;
  description: string;
  businessAreaId?: string;
};

type OperationalKpiSearchSeed = KpiSeed & {
  id: string;
  unitOfMeasure: string;
  displayUnitLabel: string;
  aliases?: string[];
};

const kpiPack: KpiSeed[] = [
  {
    name: 'Supplier On-Time Delivery',
    description: 'Timeliness of critical supplier commitments.',
    businessAreaId: 'ba-supply',
  },
  {
    name: 'Supplier Lead Time',
    description: 'Elapsed time for supplier delivery commitments.',
    businessAreaId: 'ba-supply',
  },
  {
    name: 'Stockout Rate',
    description: 'Frequency of critical part stockout events.',
    businessAreaId: 'ba-supply',
  },
  {
    name: 'Inventory Turns',
    description: 'Rate at which inventory is used and replenished.',
    businessAreaId: 'ba-supply',
  },
  {
    name: 'Spare Parts Availability',
    description: 'Readiness of high-priority spare parts for service events.',
    businessAreaId: 'ba-mro',
  },
  {
    name: 'Expedite Rate',
    description: 'Frequency of urgent material expediting activity.',
    businessAreaId: 'ba-supply',
  },
  {
    name: 'Material Readiness Rate',
    description: 'Share of planned work with required material ready.',
    businessAreaId: 'ba-mfg',
  },
  {
    name: 'Throughput',
    description:
      'Volume of completed production work through constrained steps.',
    businessAreaId: 'ba-mfg',
  },
  {
    name: 'Downtime',
    description: 'Time production assets are unavailable for planned work.',
    businessAreaId: 'ba-mfg',
  },
  {
    name: 'OEE',
    description:
      'Overall equipment effectiveness across production operations.',
    businessAreaId: 'ba-mfg',
  },
  {
    name: 'Work-in-Progress Aging',
    description: 'Age of in-process work before completion or movement.',
    businessAreaId: 'ba-mfg',
  },
  {
    name: 'Rework Rate',
    description: 'Share of work requiring rework after initial execution.',
    businessAreaId: 'ba-mfg',
  },
  {
    name: 'Schedule Adherence',
    description: 'Reliability of execution against the production schedule.',
    businessAreaId: 'ba-mfg',
  },
  {
    name: 'Aircraft Turnaround Time',
    description:
      'Elapsed time to complete aircraft maintenance or support turnaround.',
    businessAreaId: 'ba-mro',
  },
  {
    name: 'AOG Duration',
    description: 'Duration of aircraft-on-ground service interruption.',
    businessAreaId: 'ba-mro',
  },
  {
    name: 'First-Time Fix Rate',
    description:
      'Share of service actions resolved successfully on the first attempt.',
    businessAreaId: 'ba-field',
  },
  {
    name: 'Maintenance Cycle Time',
    description: 'Elapsed time to complete maintenance work.',
    businessAreaId: 'ba-mro',
  },
  {
    name: 'Service Readiness Rate',
    description:
      'Readiness of people, parts, information, and support actions for service work.',
    businessAreaId: 'ba-mro',
  },
  {
    name: 'Return-to-Service Time',
    description: 'Elapsed time to return supported assets to service.',
    businessAreaId: 'ba-mro',
  },
  {
    name: 'Average Response Time',
    description: 'Average time to acknowledge or route a support case.',
    businessAreaId: 'ba-customer',
  },
  {
    name: 'Escalation Rate',
    description:
      'Frequency of support cases escalating beyond normal handling.',
    businessAreaId: 'ba-customer',
  },
  {
    name: 'Case Aging',
    description: 'Age of open support cases awaiting action or resolution.',
    businessAreaId: 'ba-customer',
  },
  {
    name: 'Resolution Time',
    description: 'Elapsed time to resolve customer or service support issues.',
    businessAreaId: 'ba-customer',
  },
  {
    name: 'Customer Satisfaction / NPS',
    description: 'Customer experience and advocacy signal.',
    businessAreaId: 'ba-customer',
  },
  {
    name: 'First Contact Resolution',
    description: 'Share of support issues resolved at first contact.',
    businessAreaId: 'ba-customer',
  },
  {
    name: 'Forecast Accuracy',
    description:
      'Accuracy of planning forecasts against actual demand or execution.',
    businessAreaId: 'ba-supply',
  },
  {
    name: 'Audit Preparation Time',
    description: 'Effort or elapsed time required to prepare audit support.',
    businessAreaId: 'ba-mfg',
  },
  {
    name: 'Nonconformance Closure Time',
    description: 'Elapsed time to close quality nonconformance items.',
    businessAreaId: 'ba-mfg',
  },
  {
    name: 'Decision Cycle Time',
    description:
      'Elapsed time to gather inputs and make operational decisions.',
  },
  {
    name: 'Data Accuracy Rate',
    description: 'Reliability of operational data used for decisions.',
  },
  {
    name: 'Completion Rate',
    description: 'Share of planned production work completed as expected.',
    businessAreaId: 'ba-mfg',
  },
  {
    name: 'Labor Productivity',
    description: 'Output or value delivered relative to labor capacity.',
    businessAreaId: 'ba-mfg',
  },
  {
    name: 'Setup / Changeover Time',
    description:
      'Elapsed time to move between production setups or configurations.',
    businessAreaId: 'ba-mfg',
  },
  {
    name: 'Tooling Availability',
    description:
      'Availability of required tooling and equipment for planned production.',
    businessAreaId: 'ba-mfg',
  },
  {
    name: 'Queue Time Between Operations',
    description: 'Elapsed wait time between production operations.',
    businessAreaId: 'ba-mfg',
  },
  {
    name: 'Build Completion On Time',
    description: 'Reliability of final build completion against commitment.',
    businessAreaId: 'ba-mfg',
  },
  {
    name: 'Final Acceptance Cycle Time',
    description:
      'Elapsed time through final inspection and acceptance activities.',
    businessAreaId: 'ba-mfg',
  },
  {
    name: 'Documentation Closeout Time',
    description: 'Time required to complete records for release.',
    businessAreaId: 'ba-mfg',
  },
  {
    name: 'Release-to-Ship / Release-to-Next-Step Time',
    description: 'Elapsed time from completion to downstream release.',
    businessAreaId: 'ba-mfg',
  },
  {
    name: 'Open Nonconformance Aging',
    description: 'Age of unresolved nonconformance items affecting completion.',
    businessAreaId: 'ba-mfg',
  },
  {
    name: 'Rework Closure Time',
    description: 'Elapsed time to close rework actions.',
    businessAreaId: 'ba-mfg',
  },
  {
    name: 'Delivery Commitment Attainment',
    description: 'Reliability of meeting delivery commitments.',
    businessAreaId: 'ba-mfg',
  },
  {
    name: 'Engineering Response Time to Production Issues',
    description:
      'Elapsed time for manufacturing engineering to respond to production blockers.',
    businessAreaId: 'ba-eng',
  },
  {
    name: 'Manufacturing Change Incorporation Time',
    description:
      'Elapsed time to incorporate manufacturing engineering changes.',
    businessAreaId: 'ba-eng',
  },
  {
    name: 'Work Instruction Accuracy / Usability',
    description:
      'Quality and usability of work instructions at the point of execution.',
    businessAreaId: 'ba-eng',
  },
  {
    name: 'Routing Accuracy',
    description: 'Reliability of routings against actual production needs.',
    businessAreaId: 'ba-eng',
  },
  {
    name: 'Process Yield',
    description: 'Yield produced by manufacturing processes.',
    businessAreaId: 'ba-eng',
  },
  {
    name: 'First Pass Yield',
    description: 'Share of work completed without rework.',
    businessAreaId: 'ba-eng',
  },
  {
    name: 'Standard Work Adoption Rate',
    description: 'Adoption of standard work across teams, cells, or sites.',
    businessAreaId: 'ba-eng',
  },
  {
    name: 'Technical Disposition Turnaround Time',
    description: 'Elapsed time to provide approved engineering disposition.',
    businessAreaId: 'ba-eng',
  },
  {
    name: 'Repair Instruction Turnaround Time',
    description: 'Elapsed time to provide approved repair guidance.',
    businessAreaId: 'ba-eng',
  },
  {
    name: 'AOG Engineering Response Time',
    description: 'Engineering response time for urgent AOG events.',
    businessAreaId: 'ba-mro',
  },
  {
    name: 'Repeat Failure Rate',
    description: 'Frequency of recurring service or reliability failures.',
    businessAreaId: 'ba-eng',
  },
  {
    name: 'Field Issue Resolution Time',
    description:
      'Elapsed time to resolve field-driven technical service issues.',
    businessAreaId: 'ba-field',
  },
  {
    name: 'Service Documentation Accuracy',
    description: 'Accuracy and usefulness of service documentation.',
    businessAreaId: 'ba-eng',
  },
  {
    name: 'Maintainability Improvement Measures',
    description:
      'Measures showing easier maintenance or improved supportability.',
    businessAreaId: 'ba-eng',
  },
];

const categoryIdOverrides: Record<string, string> = {
  'Operational Efficiency': 'cat-operational-efficiency',
  'Supply Chain Performance': 'cat-supply-chain',
  'Inventory and Spare Parts Optimization': 'cat-inventory',
  'Manufacturing Operations Execution': 'cat-manufacturing',
  'Production Completion and Delivery Readiness': 'cat-completion',
  'Manufacturing Engineering Effectiveness': 'cat-engineering',
  'Service Engineering Effectiveness': 'cat-service-engineering',
  'Field Service and MRO Support': 'cat-service',
  'Customer Support Effectiveness': 'cat-customer-support',
  'Visibility and Traceability': 'cat-visibility',
};

const subtypeIdOverrides: Record<string, string> = {
  'Operational Efficiency::Manual Effort Reduction': 'sub-manual-effort',
  'Supply Chain Performance::Supplier Visibility': 'sub-supplier-visibility',
  'Inventory and Spare Parts Optimization::Spare Parts Availability':
    'sub-spare-parts-availability',
  'Manufacturing Operations Execution::Work-in-Progress Control':
    'sub-wip-control',
  'Production Completion and Delivery Readiness::Build Completion Readiness':
    'sub-completion-readiness',
  'Manufacturing Engineering Effectiveness::Work Instruction Quality':
    'sub-work-instruction-quality',
  'Service Engineering Effectiveness::Technical Disposition Speed':
    'sub-technical-disposition',
  'Field Service and MRO Support::Aircraft-on-Ground Response Support':
    'sub-aog-response',
  'Customer Support Effectiveness::Response Time Improvement':
    'sub-support-triage',
  'Visibility and Traceability::End-to-End Visibility':
    'sub-operational-visibility',
};

const templateIdOverrides: Record<string, string> = {
  'Supplier shortage risk surfaced before line impact':
    'template-supplier-delays',
  'Improved availability of critical spare parts':
    'template-spare-availability',
  'Better visibility into open items preventing completion':
    'template-completion-blockers',
  'Better control of stalled or aging WIP': 'template-wip-control',
  'Improved quality and usability of work instructions':
    'template-work-instructions',
  'Faster engineering disposition of service issues':
    'template-disposition-speed',
  'Faster triage of incoming support issues': 'template-support-triage',
  'Improved end-to-end operational visibility': 'template-operational-view',
};

const kpiIdOverrides: Record<string, string> = {
  'Supplier On-Time Delivery': 'kpi-supplier-otd',
  'Stockout Rate': 'kpi-stockout-rate',
  'Spare Parts Availability': 'kpi-spare-parts-availability',
  'Build Completion On Time': 'kpi-build-completion',
  'Documentation Closeout Time': 'kpi-documentation-closeout',
  Throughput: 'kpi-throughput',
  'First Pass Yield': 'kpi-first-pass-yield',
  'Technical Disposition Turnaround Time': 'kpi-disposition-turnaround',
  'AOG Engineering Response Time': 'kpi-aog-response',
  'Average Response Time': 'kpi-support-response',
};

const kpiUnitOfMeasure: Record<string, string> = {
  'Supplier On-Time Delivery': '% on time',
  'Supplier Lead Time': 'days',
  'Stockout Rate': '% stockout',
  'Inventory Turns': 'turns',
  'Spare Parts Availability': '% available',
  'Expedite Rate': 'expedites',
  'Material Readiness Rate': '% ready',
  Throughput: 'units',
  Downtime: 'hours',
  OEE: '% effective',
  'Work-in-Progress Aging': 'days',
  'Rework Rate': '% rework',
  'Schedule Adherence': '% on schedule',
  'Aircraft Turnaround Time': 'days',
  'AOG Duration': 'hours',
  'First-Time Fix Rate': '% first fix',
  'Maintenance Cycle Time': 'days',
  'Service Readiness Rate': '% ready',
  'Return-to-Service Time': 'hours',
  'Average Response Time': 'hours',
  'Escalation Rate': '% escalated',
  'Case Aging': 'days',
  'Resolution Time': 'hours',
  'Customer Satisfaction / NPS': 'NPS',
  'First Contact Resolution': '% resolved',
  'Forecast Accuracy': '% accurate',
  'Audit Preparation Time': 'hours',
  'Nonconformance Closure Time': 'days',
  'Decision Cycle Time': 'days',
  'Data Accuracy Rate': '% accurate',
  'Completion Rate': '% complete',
  'Labor Productivity': 'output/FTE',
  'Setup / Changeover Time': 'hours',
  'Tooling Availability': '% available',
  'Queue Time Between Operations': 'hours',
  'Build Completion On Time': '% on time',
  'Final Acceptance Cycle Time': 'days',
  'Documentation Closeout Time': 'days',
  'Release-to-Ship / Release-to-Next-Step Time': 'days',
  'Open Nonconformance Aging': 'days',
  'Rework Closure Time': 'days',
  'Delivery Commitment Attainment': '% attained',
  'Engineering Response Time to Production Issues': 'hours',
  'Manufacturing Change Incorporation Time': 'days',
  'Work Instruction Accuracy / Usability': '% usable',
  'Routing Accuracy': '% accurate',
  'Process Yield': '% yield',
  'First Pass Yield': '% yield',
  'Standard Work Adoption Rate': '% adopted',
  'Technical Disposition Turnaround Time': 'hours',
  'Repair Instruction Turnaround Time': 'hours',
  'AOG Engineering Response Time': 'hours',
  'Repeat Failure Rate': '% repeat',
  'Field Issue Resolution Time': 'hours',
  'Service Documentation Accuracy': '% accurate',
  'Maintainability Improvement Measures': 'measure index',
};

const coreOperationalKpiPack: OperationalKpiSearchSeed[] = kpiPack.map(
  (kpi) => ({
    id: kpiId(kpi.name),
    name: kpi.name,
    description: kpi.description,
    unitOfMeasure: kpiUnitOfMeasure[kpi.name] ?? 'count',
    displayUnitLabel: kpiUnitOfMeasure[kpi.name] ?? 'count',
  }),
);

const supplementalOperationalKpiPack: OperationalKpiSearchSeed[] =
  OPERATIONAL_KPI_DEFINITIONS.filter(
    (definition) =>
      !coreOperationalKpiPack.some((coreKpi) => coreKpi.id === definition.id),
  ).map((definition) => ({
    id: definition.id,
    name: definition.name,
    description: `${definition.primaryMeasure.displayValue}. ${definition.measureCategory} measure for ${definition.operationalDomain}.`,
    unitOfMeasure: definition.primaryMeasure.unitOfMeasure,
    displayUnitLabel: definition.displayUnitLabel,
    aliases: definition.aliases,
  }));

const operationalKpiPack: OperationalKpiSearchSeed[] = [
  ...coreOperationalKpiPack,
  ...supplementalOperationalKpiPack,
];

const compactNameOverrides: Record<string, string> = {
  'Time Savings and Cycle Time': 'Cycle Time',
  'Inventory and Spare Parts Optimization': 'Inventory & Spares',
  'Manufacturing Operations Execution': 'Mfg. Operations',
  'Production Completion and Delivery Readiness': 'Completion Readiness',
  'Manufacturing Engineering Effectiveness': 'Mfg. Engineering',
  'Service Engineering Effectiveness': 'Service Engineering',
  'Customer Support Effectiveness': 'Support Experience',
  'Standardization and Process Consistency': 'Standardization',
  'Data Quality and Information Reliability': 'Data Reliability',
  'Workforce Productivity and Experience': 'Workforce Productivity',
  'Aircraft-on-Ground Response Support': 'AOG Response',
  'Planning Cycle Improvement': 'Planning Cycle',
  'Inventory Cost Optimization': 'Inventory Cost',
  'Production Completion Readiness': 'Completion Readiness',
  'Labor Productivity and Coordination': 'Labor Productivity',
  'Material Readiness for Production': 'Material Readiness',
  'Tooling, Fixture, and Method Readiness': 'Tooling & Methods',
  'Completion Rate and Output Reliability': 'Output Reliability',
  'Inspection and Acceptance Readiness': 'Inspection Readiness',
  'Documentation and Record Completion': 'Record Completion',
  'Release-to-Next-Step Readiness': 'Release Readiness',
  'Engineering Response to Production Issues': 'Engineering Response',
  'Process Definition and Routing Quality': 'Routing Quality',
  'Change Incorporation and Engineering Release': 'Change Release',
  'Yield and Rework Improvement Support': 'Yield & Rework',
  'Repair Scheme / Repair Instruction Support': 'Repair Instructions',
  'AOG / Urgent Service Engineering Support': 'AOG Engineering',
  'Parts Substitution / Alternate Supportability': 'Parts Substitution',
};

export const taxonomyPack = parseTaxonomySource(taxonomySource);

export const valueCategories: ValueCategory[] = taxonomyPack.map(
  (category, index) =>
    ({
      id: categoryId(category.name),
      categoryKey: slug(category.name),
      categoryName: category.name,
      shortName: compactTaxonomyName(category.name),
      displayName: compactTaxonomyName(category.name),
      description: category.description,
      colorToken: category.colorToken,
      iconKey: iconKey(category.name),
      sortOrder: index + 1,
      isSeeded: true,
    }) as ValueCategory & { sortOrder: number },
);

export const valueSubTypes: ValueSubType[] = taxonomyPack.flatMap((category) =>
  category.subtypes.map(
    (subtype, index) =>
      ({
        id: subtypeId(category.name, subtype.name),
        valueCategoryId: categoryId(category.name),
        subtypeKey: slug(subtype.name),
        subtypeName: subtype.name,
        shortName: compactTaxonomyName(subtype.name),
        displayName: compactTaxonomyName(subtype.name),
        description: `${subtype.name} value patterns for ${category.name.toLowerCase()}.`,
        sortOrder: index + 1,
        isSeeded: true,
      }) as ValueSubType & { sortOrder: number },
  ),
);

export const valueTemplates: ValueTemplate[] = taxonomyPack.flatMap(
  (category) =>
    category.subtypes.flatMap((subtype) =>
      subtype.templates.map((template, index) => {
        const defaultTitle = defaultBusinessTitle(
          template,
          subtype.name,
          category.name,
        );
        const metadataContext = `${template} ${defaultTitle}`;
        return {
          id: templateId(category.name, subtype.name, template, index),
          valueCategoryId: categoryId(category.name),
          valueSubTypeId: subtypeId(category.name, subtype.name),
          templateName: template,
          shortLabel: template,
          defaultTitle,
          shortTitle: businessOutcomeTitle(
            defaultTitle,
            subtype.name,
            category.name,
          ),
          displayTitle: businessOutcomeTitle(
            defaultTitle,
            subtype.name,
            category.name,
          ),
          defaultOutcomeStatement: defaultBusinessOutcomeStatement(
            template,
            defaultTitle,
            subtype.name,
            category.name,
          ),
          defaultDescription: `${defaultTitle} pattern for ${subtype.name.toLowerCase()} value capture.`,
          defaultQuantificationType: quantificationType(defaultTitle),
          defaultBeneficiaryType: beneficiaryType(category.name),
          impactTypes: impactTypes(
            category.name,
            subtype.name,
            metadataContext,
          ),
          evidenceType: evidenceType(defaultTitle),
          measureStyle: measureStyle(defaultTitle),
          kpiTags: kpiTags(category.name, subtype.name, metadataContext),
          suggestedKpis: suggestedKpis(
            category.name,
            subtype.name,
            metadataContext,
          ),
          defaultNeedleMoverScore: defaultNeedleMoverScore(
            category.name,
            defaultTitle,
          ),
          suggestedKpiKeywords: keywordsFor(
            category,
            subtype.name,
            metadataContext,
          ),
          industryScope: category.industryScope,
          functionalScope: category.functionalScope,
          isSeeded: true,
          isActive: true,
          version: 1,
        };
      }),
    ),
);

const coreKpis: Kpi[] = kpiPack.map((kpi) => ({
  id: kpiId(kpi.name),
  kpiKey: slug(kpi.name),
  kpiName: kpi.name,
  description: kpi.description,
  businessAreaId: kpi.businessAreaId,
  unitOfMeasure: kpiUnitOfMeasure[kpi.name] ?? 'count',
}));

const coreKpiIds = new Set(coreKpis.map((kpi) => kpi.id));

const supplementalKpis: Kpi[] = OPERATIONAL_KPI_DEFINITIONS.filter(
  (definition) => !coreKpiIds.has(definition.id),
).map((definition) => ({
  id: definition.id,
  kpiKey: slug(definition.name),
  kpiName: definition.name,
  description: `${definition.primaryMeasure.displayValue}. ${definition.measureCategory} measure for ${definition.operationalDomain}.`,
  unitOfMeasure: definition.primaryMeasure.unitOfMeasure,
  displayUnitLabel: definition.displayUnitLabel,
  businessCapability: definition.businessCapability,
  executiveFamily: definition.executiveFamily,
  operationalDomain: definition.operationalDomain,
  measureCategory: definition.measureCategory,
  primaryMeasureName: definition.primaryMeasure.measureName,
  evidenceType: definition.evidenceType,
  direction: definition.primaryMeasure.direction,
  operationalImpactMeasure: {
    ...definition,
    contributingProgramIds: [],
    contributingInitiativeIds: [],
    contributingValueItemIds: [],
  },
}));

export const kpis: Kpi[] = [...coreKpis, ...supplementalKpis];

export const taxonomyStats = {
  categoryCount: valueCategories.length,
  subtypeCount: valueSubTypes.length,
  templateCount: valueTemplates.length,
  kpiCount: kpis.length,
};

export function categoryId(categoryName: string) {
  return categoryIdOverrides[categoryName] ?? `cat-${dashSlug(categoryName)}`;
}

export function subtypeId(categoryName: string, subtypeName: string) {
  return (
    subtypeIdOverrides[`${categoryName}::${subtypeName}`] ??
    `sub-${dashSlug(categoryName)}-${dashSlug(subtypeName)}`
  );
}

export function templateId(
  categoryName: string,
  subtypeName: string,
  templateName: string,
  index: number,
) {
  return (
    templateIdOverrides[templateName] ??
    `template-${dashSlug(categoryName)}-${dashSlug(subtypeName)}-${String(index + 1).padStart(2, '0')}`
  );
}

export function kpiId(kpiName: string) {
  return kpiIdOverrides[kpiName] ?? `kpi-${dashSlug(kpiName)}`;
}

export function slug(value: string) {
  return value
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/\//g, ' ')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function parseTaxonomySource(source: string): ParsedCategory[] {
  const categories: ParsedCategory[] = [];
  let currentCategory: ParsedCategory | undefined;
  let currentSubtype: ParsedSubtype | undefined;

  for (const rawLine of source.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) {
      continue;
    }
    if (line.startsWith('# ')) {
      const [name, description, colorToken, functionalScope, industryScope] =
        line
          .slice(2)
          .split('|')
          .map((part) => part.trim());
      currentCategory = {
        name,
        description,
        colorToken,
        functionalScope,
        industryScope,
        subtypes: [],
      };
      categories.push(currentCategory);
      currentSubtype = undefined;
      continue;
    }
    if (line.startsWith('## ')) {
      currentSubtype = { name: line.slice(3).trim(), templates: [] };
      currentCategory?.subtypes.push(currentSubtype);
      continue;
    }
    if (line.startsWith('- ')) {
      currentSubtype?.templates.push(line.slice(2).trim());
    }
  }

  return categories;
}

function dashSlug(value: string) {
  return slug(value).replace(/_/g, '-');
}

function compactTaxonomyName(name: string) {
  return (
    compactNameOverrides[name] ??
    name
      .replace(/Manufacturing/g, 'Mfg.')
      .replace(/ and /g, ' & ')
      .replace(/ \/ /g, ' / ')
  );
}

function iconKey(categoryName: string) {
  const key = categoryName.toLowerCase();
  if (/inventory|spare|supply/.test(key)) {
    return 'boxes';
  }
  if (/manufacturing|production/.test(key)) {
    return 'factory';
  }
  if (/engineering/.test(key)) {
    return 'wrench';
  }
  if (/customer|support/.test(key)) {
    return 'headphones';
  }
  if (/risk|compliance|quality/.test(key)) {
    return 'shield';
  }
  if (/cost/.test(key)) {
    return 'wallet';
  }
  if (/visibility|data|traceability/.test(key)) {
    return 'scan-search';
  }
  return 'target';
}

function businessOutcomeTitle(
  template: string,
  subtypeName: string,
  categoryName: string,
) {
  const scope = `${categoryName} ${subtypeName} ${template}`.toLowerCase();
  const specificTitle = specificBusinessTitle(template, scope);
  const visibilityTitlePattern = /^(?:Improved|Better) visibility/;
  if (specificTitle) {
    return specificTitle;
  }
  if (
    /^Reduced /.test(template) &&
    /manual|administrative|coordination/.test(scope)
  ) {
    return template.replace(/^Reduced /, 'Reduced manual ');
  }
  if (visibilityTitlePattern.test(template) && /supplier/.test(scope)) {
    return 'Supplier shortage risk surfaced before line impact';
  }
  if (
    visibilityTitlePattern.test(template) &&
    /inventory|parts|material/.test(scope)
  ) {
    return 'Inventory constraints surfaced before recovery risk';
  }
  if (/^Faster /.test(template) && /engineering|disposition/.test(scope)) {
    return template.replace(/^Faster /, 'Faster engineering ');
  }
  if (/^Improved /.test(template) && /customer|support/.test(scope)) {
    return template.replace(/^Improved /, 'Improved support ');
  }
  return template;
}

function defaultBusinessTitle(
  template: string,
  subtypeName: string,
  categoryName: string,
) {
  const scope = `${categoryName} ${subtypeName} ${template}`.toLowerCase();
  if (
    /improved quality and usability of work instructions|operator instruction package|work instruction readiness/.test(
      scope,
    )
  ) {
    return 'Clearer work instructions for build execution';
  }
  if (
    /better visibility into vendor commitments|supplier commitment gaps|past-due po|past due po|purchase order|supplier promise/.test(
      scope,
    )
  ) {
    return 'Faster shortage recovery from supplier commitment gaps';
  }
  if (/manufacturing performance downtime reduction reduced operational downtime risk/.test(scope)) {
    return 'Machine capacity risk surfaced before downtime impact';
  }
  return template;
}

function specificBusinessTitle(template: string, scope: string) {
  const rules: Array<[RegExp, string]> = [
    [/status reconciliation/, 'Reduced manual status reconciliation time'],
    [/planning cycle time/, 'Reduced planning cycle time'],
    [/supplier delays/, 'Supplier shortage risk surfaced before line impact'],
    [
      /vendor commitments|supplier commitment gaps|past-due po|past due po|purchase order|supplier promise/,
      'Faster shortage recovery from supplier commitment gaps',
    ],
    [
      /missing parts|part shortages|stockout/,
      'Reduced downtime from missing spare parts',
    ],
    [/production bottlenecks/, 'Faster production blocker resolution'],
    [
      /shop-floor issues|engineering response/,
      'Faster production engineering response',
    ],
    [
      /completion blockers|open items preventing completion/,
      'Faster closure of completion blockers',
    ],
    [/work-in-progress|wip/, 'Better control of stalled in-process work'],
    [
      /customer case blockers|support case blockers/,
      'Customer support blockers surfaced before escalation aging',
    ],
    [
      /urgent service|aircraft-on-ground|aog/,
      'Faster urgent service recovery support',
    ],
    [
      /repair guidance|repair instructions/,
      'Faster repair instruction readiness',
    ],
    [
      /reduced operational downtime risk|machine capacity risk surfaced/,
      'Machine capacity risk surfaced before downtime impact',
    ],
    [/audit|compliance/, 'Reduced effort to prove compliance readiness'],
    [/rework|nonconformance/, 'Faster rework and nonconformance closure'],
    [/tooling|fixture/, 'Improved readiness of production tooling'],
  ];
  return rules.find(([pattern]) => pattern.test(`${template} ${scope}`))?.[1];
}

function defaultBusinessOutcomeStatement(
  template: string,
  defaultTitle: string,
  subtypeName: string,
  categoryName: string,
) {
  const scope =
    `${categoryName} ${subtypeName} ${template} ${defaultTitle}`.toLowerCase();
  if (
    /improved quality and usability of work instructions|clearer work instructions for build execution/.test(
      scope,
    )
  ) {
    return 'Manufacturing engineering and production teams can clarify operator instructions before unclear steps slow build execution.';
  }
  if (/supplier commitment gaps|vendor commitments/.test(scope)) {
    return 'Supply chain and materials teams can prioritize late purchase orders, supplier commitment gaps, and buyer follow-up sooner, reducing schedule risk before material constraints affect committed work.';
  }
  if (/machine capacity risk surfaced|reduced operational downtime risk/.test(scope)) {
    return 'Production and maintenance teams can see constrained-machine capacity risk earlier, lowering the risk of avoidable downtime surprises before production flow is interrupted.';
  }
  return outcomeStatement(defaultTitle, subtypeName, categoryName);
}

function outcomeStatement(
  template: string,
  subtypeName: string,
  categoryName: string,
) {
  const scope = `${categoryName} ${subtypeName} ${template}`.toLowerCase();
  const subject = outcomeSubject(scope);
  const tail = outcomeTail(scope, template);
  return `${subject} can now ${actionPhrase(template)}, ${tail}.`;
}

function actionPhrase(template: string) {
  const replacements: Array<[RegExp, string]> = [
    [/^Earlier identification of (.+)$/i, 'identify $1 earlier'],
    [/^Faster identification of (.+)$/i, 'identify $1 faster'],
    [/^Faster detection of (.+)$/i, 'detect $1 faster'],
    [/^Faster recognition of (.+)$/i, 'recognize $1 faster'],
    [/^Faster visibility into (.+)$/i, 'gain visibility into $1 faster'],
    [/^(.+) surfaced before (.+)$/i, 'surface $1 before $2'],
    [/^Faster response to (.+)$/i, 'respond to $1 faster'],
    [/^Faster escalation handling$/i, 'handle escalations faster'],
    [/^Faster recovery from (.+)$/i, 'recover from $1 faster'],
    [/^Faster closure of (.+)$/i, 'close $1 faster'],
    [/^Faster turnaround of (.+)$/i, 'turn around $1 faster'],
    [/^Faster coordination between (.+)$/i, 'coordinate $1 faster'],
    [
      /^Faster technical support during (.+)$/i,
      'provide technical support during $1 faster',
    ],
    [/^Faster incorporation of (.+)$/i, 'incorporate $1 faster'],
    [/^Faster readiness of (.+)$/i, 'prepare $1 faster'],
    [/^Faster (.+)$/i, 'complete $1 faster'],
    [/^Earlier visibility into (.+)$/i, 'gain earlier visibility into $1'],
    [/^Earlier (.+)$/i, 'gain earlier $1'],
    [
      /^More reliable understanding of (.+)$/i,
      'build a more reliable understanding of $1',
    ],
    [/^More reliable (.+)$/i, 'make $1 more reliable'],
    [/^More consistent (.+)$/i, 'make $1 more consistent'],
    [/^Reduced /, 'reduce '],
    [/^Improved /, 'improve '],
    [/^Better /, 'gain better '],
    [/^Shortened /, 'shorten '],
    [/^Simplified /, 'simplify '],
    [/^Lower /, 'lower '],
    [/^Stronger /, 'strengthen '],
    [/^Increased /, 'increase '],
  ];
  const match = replacements.find(([pattern]) => pattern.test(template));
  if (!match) {
    return template.charAt(0).toLowerCase() + template.slice(1);
  }
  return template.replace(match[0], match[1]);
}

function outcomeSubject(scope: string) {
  if (
    /customer support|customer|case|escalation|service experience/.test(scope)
  ) {
    return 'Support teams';
  }
  if (
    /aog|aircraft|mro|field service|return-to-service|repair|maintenance|service engineering|technical disposition|service documentation|maintainability|reliability|parts substitution/.test(
      scope,
    )
  ) {
    return 'MRO, field service, and service engineering teams';
  }
  if (
    /manufacturing engineering|process definition|routing|work instruction|engineering response|process optimization|fixture|change incorporation|engineering release|manufacturing methods/.test(
      scope,
    )
  ) {
    return 'Manufacturing engineering teams';
  }
  if (
    /manufacturing|production|shop|build|inspection|acceptance|nonconformance|work-in-progress|wip|yield|tooling|schedule|labor|changeover|output/.test(
      scope,
    )
  ) {
    return 'Manufacturing teams';
  }
  if (
    /supply|supplier|inventory|spare|stockout|vendor|lead time|parts|material|shortage|replenishment/.test(
      scope,
    )
  ) {
    return 'Supply chain and materials teams';
  }
  if (/decision|planning|scenario|forecast/.test(scope)) {
    return 'Planners and leaders';
  }
  if (/quality|compliance|audit|nonconformance|process adherence/.test(scope)) {
    return 'Quality and compliance teams';
  }
  if (/workforce|productivity|frustration|collaboration/.test(scope)) {
    return 'Operational teams';
  }
  return 'Operations teams';
}

type OutcomeRule = {
  pattern: RegExp;
  options: string[];
};

function specificOutcomeRules(): OutcomeRule[] {
  return [
    {
      pattern:
        /manual coordination|handoff|coordination friction|cross-team|between teams/,
      options: [
        'reducing the coordination loops that slow work between planning, execution, and support teams',
        'keeping owners and next actions clearer when work crosses functions or shifts',
        'making handoffs easier to complete without repeated clarification or informal follow-up',
        'helping teams resolve ownership questions before they turn into avoidable delay',
      ],
    },
    {
      pattern:
        /chasing updates|status reconciliation|compile operational information|status transparency|requesting updates/,
      options: [
        'reducing time lost to manual status checks and conflicting updates',
        'giving teams a more current view of progress, blockers, and ownership',
        'making operating reviews easier to prepare without rebuilding status from multiple sources',
        'helping leaders and coordinators act from shared current-state information',
      ],
    },
    {
      pattern:
        /duplicate administrative|administrative burden|low-value status|validating information manually/,
      options: [
        'freeing planners and coordinators to spend more time on exceptions and decisions',
        'removing low-value effort from recurring coordination and reporting work',
        'helping skilled teams stay focused on operational judgment instead of clerical cleanup',
        'reducing re-entry, rework, and avoidable reconciliation in daily execution',
      ],
    },
    {
      pattern: /flow across operational steps|operational steps/,
      options: [
        'making the path from one operating step to the next clearer and easier to manage',
        'reducing waiting time created by unclear sequence, ownership, or readiness between steps',
        'helping teams keep routine work moving when multiple functions touch the same process',
        'giving coordinators better visibility into where the next action should happen',
      ],
    },
    {
      pattern: /bottleneck/,
      options: [
        'helping teams see the constrained point in routine work before queues build up',
        'making recurring blockers easier to prioritize against daily operating commitments',
        'giving owners clearer signals on where small delays are starting to stack up',
        'reducing hidden constraint impact before it slows downstream work',
      ],
    },
    {
      pattern: /workflow execution|operational workflow/,
      options: [
        'turning routine execution into a clearer path of owners, handoffs, and next actions',
        'making recurring operational work easier to complete without side-channel coordination',
        'reducing uncertainty about what should happen next when work moves across teams',
        'helping teams execute repeatable workflows with fewer avoidable stops',
      ],
    },
    {
      pattern: /process steps|unnecessary process/,
      options: [
        'removing extra touchpoints that slow work without improving control or decision quality',
        'helping teams focus on the steps that actually move the work toward completion',
        'reducing avoidable handoffs, reviews, or checks that create operating drag',
        'making routine processes easier to follow without adding coordination overhead',
      ],
    },
    {
      pattern:
        /bottleneck|process steps|workflow execution|operational steps|production flow|flow through|throughput/,
      options: [
        'making constraints easier to see and clear before they slow the next step',
        'helping work move through critical steps with less waiting and fewer avoidable stops',
        'giving teams a clearer path to protect flow across constrained operations',
        'reducing hidden queues and stalled work that can erode throughput performance',
      ],
    },
    {
      pattern:
        /issue triage|operational issues|escalation handling|follow-through|response coordination/,
      options: [
        'helping urgent issues reach the right owner before response time stretches',
        'making triage, escalation, and follow-through easier to coordinate under pressure',
        'reducing delay between issue discovery, ownership, and corrective action',
        'giving teams clearer response signals when blockers begin to affect operations',
      ],
    },
    {
      pattern:
        /aircraft|aog|aircraft-on-ground|return-to-service|urgent repairs|urgent maintenance/,
      options: [
        'helping protect aircraft return-to-service timing when parts, repair guidance, or support actions are constrained',
        'giving AOG and urgent service teams clearer readiness signals before recovery work stalls',
        'keeping engineering, materials, and field support aligned during high-priority service events',
        'reducing the risk that urgent maintenance work waits on missing ownership, material status, or technical guidance',
      ],
    },
    {
      pattern:
        /maintenance turnaround|maintenance cycle|service interruption|service blockers|field work|first-time fix|first time fix/,
      options: [
        'helping maintenance and field teams prepare the information, materials, and actions needed for successful service execution',
        'reducing the chance that field work is delayed by incomplete readiness or unresolved support blockers',
        'making service recovery easier to coordinate across technicians, materials, engineering, and support functions',
        'helping improve first-time fix readiness and reduce repeat effort in support delivery',
      ],
    },
    {
      pattern: /supplier|vendor|inbound|lead-time|lead time|long-lead/,
      options: [
        'giving planners earlier warning when supplier commitments may affect scheduled production or service work',
        'making inbound timing, vendor commitments, and supply risk easier to compare before plans are disrupted',
        'helping teams prioritize constrained supplier follow-up around the work most at risk',
        'reducing uncertainty around external dependencies that can affect material readiness',
      ],
    },
    {
      pattern:
        /shortage|stockout|spare parts|part availability|missing parts|critical parts|emergency sourcing/,
      options: [
        'helping teams see part gaps before they delay production, maintenance, or customer support work',
        'making constrained and high-priority materials easier to prioritize across competing demand',
        'reducing reactive expediting pressure by surfacing availability risk sooner',
        'giving planners a clearer view of which materials need action before work reaches the point of use',
      ],
    },
    {
      pattern:
        /inventory|replenishment|stock levels|on-hand|parts location|inventory movement|usage patterns/,
      options: [
        'giving materials teams a more dependable view of location, movement, and coverage',
        'helping replenishment decisions reflect actual demand patterns instead of late manual signals',
        'reducing uncertainty around inventory status when service or production work depends on scarce materials',
        'making inventory coverage easier to balance against carrying cost and readiness needs',
      ],
    },
    {
      pattern:
        /equipment|downtime|tooling|asset readiness|unavailable tooling|changeover|setup/,
      options: [
        'helping production teams prepare equipment, tooling, and assets before they become schedule blockers',
        'making readiness constraints easier to resolve before downtime or changeover loss grows',
        'giving supervisors clearer signals on equipment and tooling risks affecting the next run',
        'reducing interruption from asset readiness gaps that are visible too late in execution',
      ],
    },
    {
      pattern: /work-in-progress|wip|stalled|aging wip|in-process|build status/,
      options: [
        'giving supervisors a clearer view of stalled, aging, or blocked in-process work',
        'making WIP status easier to trust across work centers, cells, and handoffs',
        'helping teams prioritize the in-flight work most likely to affect completion timing',
        'reducing uncertainty around where production work stands and what is preventing movement',
      ],
    },
    {
      pattern:
        /quality|defect|rework|nonconformance|first-pass|yield|corrective action/,
      options: [
        'helping teams spot repeat quality patterns before they drive more rework or completion delay',
        'making unresolved defects and quality blockers easier to prioritize against delivery commitments',
        'giving quality, engineering, and production teams a clearer basis for corrective action',
        'reducing the time between quality signal, ownership, and closure activity',
      ],
    },
    {
      pattern:
        /inspection|acceptance|documentation|records|closeout|release-to-next-step|product release/,
      options: [
        'helping final completion work move through inspection, records, and release gates with fewer surprises',
        'making late-stage blockers visible while there is still time to protect delivery timing',
        'giving teams clearer control over the evidence and closeout work needed for release',
        'reducing delay between finished work, required acceptance, and downstream handoff',
      ],
    },
    {
      pattern:
        /routing|work instruction|process definition|manufacturing methods|process optimization|fixture|engineering release|engineering changes/,
      options: [
        'giving operators clearer technical guidance at the point of execution',
        'helping production and manufacturing engineering stay aligned on how work should be performed',
        'reducing execution friction caused by unclear methods, late changes, or incomplete readiness',
        'making engineered process improvements easier to convert into repeatable shop-floor practice',
      ],
    },
    {
      pattern:
        /technical disposition|repair instruction|repair guidance|service documentation|repair scheme|field issue resolution|technical service/,
      options: [
        'helping field and service teams get approved technical direction before service work stalls',
        'reducing wait time for engineering guidance during complex maintenance and repair events',
        'making repair instructions and service documentation easier to apply consistently in the field',
        'keeping service execution moving when technical decisions are on the critical path',
      ],
    },
    {
      pattern:
        /maintainability|serviceability|repeat failure|recurring service|failure modes|alternate|substitution/,
      options: [
        'helping service engineering reduce repeat disruption and improve long-term supportability',
        'giving teams better options when material constraints or recurring failures threaten service continuity',
        'making product support lessons easier to turn into maintainability, reliability, or alternate-path improvements',
        'reducing the support burden created by repeat issues, hard-to-service designs, or unavailable original parts',
      ],
    },
    {
      pattern:
        /customer|case|escalation|support responsiveness|support case|first contact|service experience/,
      options: [
        'helping customer-impacting blockers get triaged and resolved with less ambiguity',
        'making open support work easier to prioritize before cases age or escalate',
        'giving support leaders a clearer view of status, ownership, and follow-through',
        'reducing uncertainty for customers and support teams during issue resolution',
      ],
    },
    {
      pattern:
        /traceability|chain-of-custody|asset|material traceability|locate high-value|location and state/,
      options: [
        'making high-value items easier to locate and track across operational handoffs',
        'giving teams a clearer record of custody, state, and movement when accountability matters',
        'reducing uncertainty around where critical assets or materials are and what condition they are in',
        'helping cross-site teams maintain visibility as items move through production, service, or support workflows',
      ],
    },
    {
      pattern:
        /single source|fragmentation|conflicting information|data reliability|data accuracy|shared operational/,
      options: [
        'reducing reconciliation effort by giving teams a shared view of trusted operating information',
        'helping decisions rely on current, consistent data instead of competing reports or stale extracts',
        'making status, planning inputs, and performance signals easier to compare across teams',
        'building a stronger foundation for enterprise reporting and cross-functional decision-making',
      ],
    },
    {
      pattern:
        /decision|prioritization|scenario|planning accuracy|forecast|demand and readiness|downstream effects/,
      options: [
        'giving planners and leaders clearer inputs for prioritization and next-step decisions',
        'making readiness, demand, and downstream impact easier to compare before plans change',
        'helping teams act on current operating signals instead of stale or fragmented inputs',
        'improving confidence in decisions when constraints, commitments, or scenarios are shifting',
      ],
    },
    {
      pattern:
        /cost|waste|carrying cost|procurement|expediting|capacity|repeat effort/,
      options: [
        'reducing avoidable expediting, rework, and capacity drag before they show up as cost pressure',
        'helping teams use existing labor, inventory, and support capacity more deliberately',
        'making cost-sensitive tradeoffs easier to see while protecting operational readiness',
        'reducing the operational waste created by late information, repeated coordination, or avoidable blockers',
      ],
    },
    {
      pattern:
        /risk|resilience|continuity|disruption|exposure|instability|under strain/,
      options: [
        'giving teams earlier warning and clearer ownership before dependencies turn into disruption',
        'helping protect critical workflows when supplier, service, or operational conditions change',
        'making exposure, constraints, and fallback options easier to assess under pressure',
        'improving response readiness when high-priority commitments depend on fragile inputs',
      ],
    },
    {
      pattern:
        /compliance|audit|control|adherence|governance|standard work|standardization/,
      options: [
        'making required controls, records, and repeatable practices easier to prove and sustain',
        'reducing variation in execution when teams, locations, or systems interpret work differently',
        'giving process owners a clearer view of adherence, ownership, and evidence',
        'helping teams rely less on informal workarounds when operating discipline matters',
      ],
    },
    {
      pattern:
        /productivity|frustration|collaboration|finding required information|manual chasing|shared understanding/,
      options: [
        'reducing the daily friction of finding information, chasing updates, and reconciling status',
        'helping teams share the same view of blockers before handoffs slow the work down',
        'freeing planners and coordinators to spend more time on exceptions and decisions',
        'making daily work feel less dependent on tribal knowledge, side channels, and repeated follow-up',
      ],
    },
  ];
}

function outcomeTail(scope: string, template: string) {
  const rule = specificOutcomeRules().find((candidate) =>
    candidate.pattern.test(scope),
  );
  if (rule) {
    return pickOutcomeTail(rule.options, scope, template);
  }
  const options = outcomeTailOptions(scope);
  return pickOutcomeTail(options, scope, template);
}

function outcomeTailOptions(scope: string) {
  if (
    /customer support|customer|case|escalation|service experience/.test(scope)
  ) {
    return [
      'helping customer-impacting blockers get triaged and resolved with less ambiguity',
      'making open support work easier to prioritize before cases age or escalate',
      'giving support leaders a clearer view of status, ownership, and follow-through',
    ];
  }
  if (
    /aog|aircraft|mro|field service|return-to-service|repair|maintenance|service engineering|technical disposition|service documentation|maintainability|reliability|parts substitution/.test(
      scope,
    )
  ) {
    return [
      'helping protect maintenance turnaround, first-time fix readiness, and return-to-service flow',
      'giving support teams clearer signals before urgent service work stalls',
      'keeping parts, repair guidance, and field actions better coordinated under time pressure',
    ];
  }
  if (
    /manufacturing engineering|process definition|routing|work instruction|engineering response|process optimization|fixture|change incorporation|engineering release|manufacturing methods/.test(
      scope,
    )
  ) {
    return [
      'so production teams get clearer technical guidance at the point of execution',
      'helping engineering support stay aligned with shop-floor blockers and release timing',
      'making methods, instructions, and technical decisions easier to apply in daily work',
    ];
  }
  if (
    /manufacturing|production|shop|build|inspection|acceptance|nonconformance|work-in-progress|wip|yield|tooling|schedule|labor|changeover|output/.test(
      scope,
    )
  ) {
    return [
      'helping shop-floor teams protect flow, schedule adherence, and completion readiness',
      'making constraints, WIP, and readiness gaps easier to act on during execution',
      'keeping production priorities clearer across cells, lines, and support functions',
    ];
  }
  if (
    /supply|supplier|inventory|spare|stockout|vendor|lead time|parts|material|shortage|replenishment/.test(
      scope,
    )
  ) {
    return [
      'giving planners earlier signals on supplier commitments, shortages, and material risk',
      'helping protect scheduled work from part gaps and late inbound supply',
      'making constrained materials easier to prioritize across production and service demand',
    ];
  }
  if (/decision|planning|scenario|forecast/.test(scope)) {
    return [
      'giving planners and leaders clearer inputs for prioritization and next-step decisions',
      'making readiness, demand, and downstream impact easier to compare before plans change',
      'helping teams act on current operating signals instead of stale or fragmented inputs',
    ];
  }
  if (/quality|compliance|audit|nonconformance|process adherence/.test(scope)) {
    return [
      'making quality gates, records, and required controls easier to manage before they become blockers',
      'helping teams spot repeat quality patterns and coordinate corrective action sooner',
      'giving audit and process owners a more reliable view of adherence and evidence',
    ];
  }
  if (/cost|waste|carrying|procurement/.test(scope)) {
    return [
      'reducing avoidable expediting, rework, and capacity drag before they show up as cost pressure',
      'helping teams use existing labor, inventory, and support capacity more deliberately',
      'making cost-sensitive tradeoffs easier to see while protecting operational readiness',
    ];
  }
  if (/risk|resilience|continuity|disruption/.test(scope)) {
    return [
      'giving teams earlier warning and clearer ownership before dependencies turn into disruption',
      'helping protect critical workflows when supplier, service, or operational conditions change',
      'making exposure, constraints, and fallback options easier to assess under pressure',
    ];
  }
  if (
    /data|information|single source|accuracy|timeliness|visibility|traceability|status/.test(
      scope,
    )
  ) {
    return [
      'creating a more reliable operating picture across teams, sites, and handoffs',
      'reducing time spent reconciling status so teams can act from shared information',
      'making current state, ownership, and exceptions easier to trust during daily work',
    ];
  }
  if (/standard|governance|process consistency/.test(scope)) {
    return [
      'making repeatable work easier to govern across teams, locations, and systems',
      'reducing reliance on informal workarounds when ownership or definitions vary',
      'giving leaders a clearer basis for consistent execution and enterprise reporting',
    ];
  }
  if (/workforce|productivity|frustration|collaboration/.test(scope)) {
    return [
      'freeing planners and coordinators to spend more time on exceptions and decisions',
      'reducing the daily friction of finding information, chasing updates, and reconciling status',
      'helping teams share the same view of blockers before handoffs slow the work down',
    ];
  }
  return [
    'keeping owners, status, and next actions clearer across routine operational handoffs',
    'helping coordinators move work forward without repeated clarification',
    'making everyday execution easier to manage before small blockers stack up',
  ];
}

function pickOutcomeTail(options: string[], scope: string, template: string) {
  return options[stableIndex(`${scope}|${template}`, options.length)];
}

function stableIndex(value: string, length: number) {
  return (
    Array.from(value).reduce(
      (total, character) => (total * 31 + character.charCodeAt(0)) >>> 0,
      7,
    ) % length
  );
}

function quantificationType(template: string): QuantificationType {
  return /reduced|faster|shortened|lower|increased/i.test(template)
    ? 'directional'
    : 'qualitative';
}

function evidenceType(template: string) {
  if (/estimated|forecast|predict|anticipation/i.test(template)) {
    return 'Forecast';
  }
  if (/reduced|faster|shortened|lower|increased/i.test(template)) {
    return 'Estimated';
  }
  return 'Qualitative Proof';
}

function measureStyle(template: string) {
  if (/rate|time|hours|cost|turns|count|cycle|downtime|lead/i.test(template)) {
    return 'Partially Quantified';
  }
  if (/reduced|faster|shortened|lower|increased/i.test(template)) {
    return 'Partially Quantified';
  }
  return 'Narrative';
}

function impactTypes(
  categoryName: string,
  subtypeName: string,
  template: string,
): ValueImpactType[] {
  const scope = `${categoryName} ${subtypeName} ${template}`.toLowerCase();
  const values: ValueImpactType[] = [];
  const add = (value: ValueImpactType, pattern: RegExp) => {
    if (pattern.test(scope) && !values.includes(value)) {
      values.push(value);
    }
  };
  add('Time', /time|cycle|faster|turnaround|response|lead|delay|closure/);
  add('Cost', /cost|waste|expedite|inventory cost|procurement/);
  add('Quality', /quality|rework|scrap|yield|first-time|first pass|defect/);
  add(
    'Risk',
    /risk|resilience|continuity|disruption|exposure|blocker|shortage|commitment gap/,
  );
  add('Revenue', /delivery|customer|service experience|commitment/);
  add(
    'Compliance',
    /compliance|audit|governance|adherence|record|certification|conformity|airworthiness|regulatory/,
  );
  add('Customer', /customer|support|case|service|field|mro/);
  add(
    'Visibility',
    /visibility|traceability|status|awareness|transparency|data/,
  );
  add(
    'Throughput',
    /throughput|flow|completion|production|output|bottleneck|machine capacity/,
  );
  add('Inventory', /inventory|spare|stockout|parts|material|supplier/);
  return values.length ? values.slice(0, 3) : ['Visibility'];
}

function kpiTags(categoryName: string, subtypeName: string, template: string) {
  const scope = `${categoryName} ${subtypeName} ${template}`.toLowerCase();
  const tags: string[] = [];
  const add = (label: string, pattern: RegExp) => {
    if (pattern.test(scope) && !tags.includes(label)) {
      tags.push(label);
    }
  };
  add('Cycle Time', /cycle|turnaround|lead time|response|resolution|closure/);
  add('Labor Hours', /labor|manual|effort|productivity|coordination/);
  add('Downtime', /downtime|equipment|asset|tooling|aog|interruption/);
  add('Backlog', /backlog|case aging|open items|nonconformance|blocked/);
  add('SLA', /sla|support|response|case|customer/);
  add('Rework', /rework|quality|defect|yield|first-time|first pass/);
  add(
    'Instruction Quality',
    /work instruction|operator instruction|standard work/,
  );
  add(
    'Routing Quality',
    /routing|route quality|process definition|work instruction/,
  );
  add('Inventory', /inventory|stockout|spare|parts|material/);
  add('Completion', /completion|release|documentation|inspection|acceptance/);
  add('On-Time Delivery', /delivery|schedule|supplier|commitment|on-time/);
  return tags.length ? tags.slice(0, 5) : ['Completion'];
}

function suggestedKpis(
  categoryName: string,
  subtypeName: string,
  template: string,
): SuggestedKpi[] {
  const scope = `${categoryName} ${subtypeName} ${template}`;
  const desired = new Set(kpiTags(categoryName, subtypeName, template));
  const candidates = operationalKpiPack
    .filter((kpi) =>
      Array.from(desired).some(
        (tag) =>
          keywordOverlap(kpi.name.toLowerCase(), tag.toLowerCase()) > 0 ||
          keywordOverlap(scope.toLowerCase(), kpi.name.toLowerCase()) > 0,
      ),
    )
    .slice(0, 5);
  const priorityCandidates = priorityKpiLabels(scope)
    .map((label) => operationalKpiPack.find((kpi) => kpi.name === label))
    .filter((kpi): kpi is OperationalKpiSearchSeed => Boolean(kpi));
  const source = candidates.length
    ? [
        ...priorityCandidates,
        ...candidates.filter(
          (candidate) =>
            !priorityCandidates.some(
              (priority) => priority.id === candidate.id,
            ),
        ),
      ]
    : operationalKpiPack.filter((kpi) =>
        keywordOverlap(
          `${categoryName} ${subtypeName}`.toLowerCase(),
          kpi.name.toLowerCase(),
        ),
      );
  const selected = source.length ? source : operationalKpiPack.slice(0, 5);
  return selected.slice(0, 5).map((kpi) => ({
    id: kpi.id,
    key: slug(kpi.name),
    label: kpi.name,
    unitOfMeasure: kpi.displayUnitLabel ?? kpi.unitOfMeasure,
    direction: kpiDirection(kpi.name),
    description: kpi.description,
  }));
}

function priorityKpiLabels(scope: string) {
  if (/certification|conformity|airworthiness|regulatory/i.test(scope)) {
    return ['Final Acceptance Cycle Time'];
  }
  if (/work instruction|operator instruction|standard work/i.test(scope)) {
    return [
      'Work Instruction Accuracy / Usability',
      'Standard Work Adoption Rate',
      'Routing Accuracy',
      'Queue Time Between Operations',
      'Engineering Response Time to Production Issues',
    ];
  }
  if (
    /supplier commitment|vendor commitments|past-due po|past due po|purchase order|asn|supplier slip/i.test(
      scope,
    )
  ) {
    return [
      'Past-Due PO Lines',
      'PO Confirmation Cycle Time',
      'ASN Accuracy',
      'Supplier Slip Warning Days',
      'Supplier On-Time Delivery',
    ];
  }
  if (
    /machine capacity|reduced operational downtime risk|downtime reduction|oee|predictive maintenance|critical machine/i.test(
      scope,
    )
  ) {
    return [
      'OEE',
      'Unplanned Downtime',
      'Critical Machine Connectivity',
      'Predictive Maintenance Alert Effectiveness',
      'MTTR',
    ];
  }
  return [];
}

function kpiDirection(kpiName: string) {
  return /rate|attainment|availability|turns|adherence|accuracy|throughput|completion|yield|satisfaction/i.test(
    kpiName,
  )
    ? 'increase'
    : 'decrease';
}

function defaultNeedleMoverScore(categoryName: string, template: string) {
  const score =
    /critical|urgent|aog|downtime|delivery|completion|supplier|stockout|risk/i.test(
      `${categoryName} ${template}`,
    )
      ? 7.5
      : /reduced|faster|improved/i.test(template)
        ? 6.5
        : 5.5;
  return score;
}

function beneficiaryType(categoryName: string): BeneficiaryType {
  if (/manufacturing|production|quality/i.test(categoryName)) {
    return 'manufacturing';
  }
  if (/supply|inventory/i.test(categoryName)) {
    return 'supply_chain';
  }
  if (/field|mro|service engineering/i.test(categoryName)) {
    return 'field_service';
  }
  if (/customer support/i.test(categoryName)) {
    return 'customer_support';
  }
  if (/decision|planning/i.test(categoryName)) {
    return 'enterprise_leadership';
  }
  return 'internal_operations';
}

function keywordsFor(
  category: ParsedCategory,
  subtypeName: string,
  template: string,
) {
  const scope = `${category.name} ${subtypeName} ${template}`;
  const words =
    `${keywordAliasesFor(scope)} ${scope} ${kpiKeywords(category.name, subtypeName)}`
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter(
        (word) =>
          word.length > 2 &&
          !['and', 'the', 'for', 'with', 'into', 'from', 'due', 'can'].includes(
            word,
          ),
      );
  return Array.from(new Set(words)).slice(0, 20);
}

function keywordAliasesFor(scope: string) {
  if (/certification/i.test(scope)) {
    return 'conformity faa as9100 airworthiness regulatory release package quality records certificate of conformity';
  }
  if (/work instruction|operator instruction|standard work/i.test(scope)) {
    return 'operator instruction package traveler revision aging standard work shop floor instructions plm mes routing clarification build execution';
  }
  if (
    /supplier commitment|vendor commitments|past-due po|past due po|purchase order/i.test(
      scope,
    )
  ) {
    return 'po confirmation past due po past-due po buyer recovery supplier portal supplier promise asn accuracy supplier slip expedite purchase order commitment recovery';
  }
  if (
    /machine capacity|reduced operational downtime risk|downtime reduction|predictive maintenance|critical machine|oee/i.test(
      scope,
    )
  ) {
    return 'machine capacity downtime risk oee predictive maintenance machine telemetry cmms maintenance work order mtbf mttr critical machine constrained equipment asset health';
  }
  return '';
}

function kpiKeywords(categoryName: string, subtypeName: string) {
  const scope = `${categoryName} ${subtypeName}`.toLowerCase();
  return operationalKpiPack
    .filter((kpi) => keywordOverlap(scope, kpi.name.toLowerCase()) > 0)
    .map((kpi) => kpi.name)
    .join(' ');
}

function keywordOverlap(left: string, right: string) {
  const leftWords = new Set(
    left.split(/[^a-z0-9]+/).filter((word) => word.length > 3),
  );
  return right.split(/[^a-z0-9]+/).filter((word) => leftWords.has(word)).length;
}
