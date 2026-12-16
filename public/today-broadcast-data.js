export const todayBroadcast = {
  "generated_at": "2026-12-16T12:23:47.079441+08:00",
  "date_label": "Dec 10–Dec 16, 2026 (UTC+8)",
  "window_start_utc8": "2026-12-10",
  "window_end_utc8": "2026-12-16",
  "pool_note": "",
  "scoring": "area-keywords-title-abstract",
  "min_score": 4,
  "note": "Top arXiv papers from the last 7 days (UTC+8), ranked by area keyword score on title and abstract (same as Top picks by area).",
  "preview_limit": 3,
  "count": 3,
  "total_count": 20,
  "picks": [
    {
      "rank": 1,
      "title": "PACE: PCIe Arbitration for Co-located GPU Execution",
      "authors": [
        "Aditya K Kamath",
        "Arvind Krishnamurthy",
        "Simon Peter"
      ],
      "score": 14,
      "abstract": "High GPU demands and expenses cause operators to frequently co-locate applications to improve GPU utilization. There is currently no effective method to arbitrate the PCIe link, which connects the GPU and CPU, across applications --- a critical point of contention when applications use large CPU memory to store data and stream across PCIe. We present PACE, PCIe Arbitration for Co-located Execution, which divides PCIe bandwidth across concurrent GPU applications. Arbitrating PCIe is difficult, as GPU-initiated accesses to CPU memory are fine-grained loads/stores indistinguishable from GPU memory accesses, and CPU-initiated transfers must adhere to stream semantics. PACE consists of two parts, PACE-GPU and PACE-CPU, managing accesses from the GPU and CPU, respectively, and handling the intricacies of each. PACE-GPU gates GPU-initiated accesses using credits and a few monitor GPU threads that arbitrate bandwidth at microsecond scales. PACE-CPU uses a server process that arbitrates PCIe requests while preserving CUDA stream semantics, splitting large transfers into smaller chunks so a high-priority copy never waits long behind a lower-priority one. We provide a library interposer and an LLVM recompilation pass using taint tracking, allowing integration with applications without manual code rewriting. PACE lets a latency-critical DLRM inference engine co-locate with a GNN training framework while staying within the required SLO, improving p50 and p99 inference latencies by 1.9X and 3.8X compared to MPS co-location. PACE also improves the throughput of an offloaded LLM inference framework by 73% when co-located with a PCIe-intensive process, reaching within 5% of isolated performance.",
      "matched_tags": [
        "llm inference",
        "throughput",
        "latency"
      ],
      "category_id": "llm-serving",
      "category_label": "LLM serving",
      "published": "2026-12-15T07:55:33Z",
      "abs_url": "https://arxiv.org/abs/2612.23957v1",
      "pdf_url": "https://arxiv.org/pdf/2612.23957v1",
      "source_feed": "cs.OS",
      "arxiv_id": "2612.23957v1"
    },
    {
      "rank": 2,
      "title": "Faster Program Loading on Linux",
      "authors": [
        "Rui Ueyama",
        "Takahiro Shinagawa"
      ],
      "score": 14,
      "abstract": "Loading a program on Linux is slow if the program depends on many or large shared libraries. Some programs take 100 milliseconds or more to reach main even when all the files are in the page cache. The main reason for this slowness is that the loader does too much work at startup. It builds the complete memory image of the process, serially, before the program runs, although the process often uses only a fraction of that image. We speed up loading by changing how the linker, the loader and the kernel share the work. First, the linker records which library defines each imported symbol, so that the loader does not have to search for it. Second, the linker stores relocations in a form that the kernel can apply, and the kernel applies them when a page is first accessed. Third, the loader does what remains, mapping files and resolving symbols, with multiple threads. For the first two, we extended ELF in a compatible way, so files produced by our linker still load on an unmodified Linux system, but without the speedup. Unlike prelinking, our design is compatible with ASLR. With our prototype, twelve programs, including FFmpeg, Clang and LibreOffice, load 2.7x to 11x faster. For example, FFmpeg reaches main in 20 ms instead of 104 ms. When these programs return from main immediately, they also exit with 26 to 76% less private dirty memory, because relocations are applied only to the pages that the program touches.",
      "matched_tags": [
        "page cache"
      ],
      "category_id": "memory-resource",
      "category_label": "Memory and Resource Management",
      "published": "2026-12-15T06:05:05Z",
      "abs_url": "https://arxiv.org/abs/2612.23814v1",
      "pdf_url": "https://arxiv.org/pdf/2612.23814v1",
      "source_feed": "cs.OS",
      "arxiv_id": "2612.23814v1"
    },
    {
      "rank": 3,
      "title": "BigRabbit: Concurrent Local MoE Serving with Dynamic Right-Sized Batching",
      "authors": [
        "Nengneng Yu",
        "Peiqing Chen",
        "Yuchen You",
        "Sixian Xiong"
      ],
      "score": 9,
      "abstract": "Self-hosted mixture-of-experts (MoE) models on consumer GPUs increasingly serve concurrent users and parallel agents. Because their weights exceed GPU memory, local engines keep only an expert cache on the GPU, where it competes with request state for memory. Decode throughput therefore peaks at an interior batch size that shrinks as contexts grow, and existing engines miss it: serial execution forfeits up to 6.35x decode throughput, and datacenter-style continuous batching loses up to 1.86x. We present BigRabbit, an offloaded MoE serving engine that keeps the batch right-sized throughout serving. BigRabbit rests on three ideas: (1) a performance model that predicts expert misses from only two workload parameters and provably has a unique optimal batch size; (2) an online learner that tracks this optimum, which we prove approximates an offline clairvoyant schedule without knowing future arrivals or output lengths; and (3) a CUDA virtual-memory pool that moves GPU memory between request state and the expert cache without copying, with surplus requests paused to host memory instead of recomputed. Across three consumer GPUs and MoE models from 35B to 320B parameters, BigRabbit averages 1.4% more decode time than an offline schedule that knows request lengths in advance, delivers up to 1.75x the decode throughput of Strata, the fastest open-source baseline, and completes a multi-agent build 1.13x faster than tuned Strata and up to 6.58x faster than other local engines.",
      "matched_tags": [
        "throughput"
      ],
      "category_id": "llm-serving",
      "category_label": "LLM serving",
      "published": "2026-12-14T18:57:31Z",
      "abs_url": "https://arxiv.org/abs/2612.22935v1",
      "pdf_url": "https://arxiv.org/pdf/2612.22935v1",
      "source_feed": "cs.OS",
      "arxiv_id": "2612.22935v1"
    }
  ],
  "all_picks": [
    {
      "rank": 1,
      "title": "PACE: PCIe Arbitration for Co-located GPU Execution",
      "authors": [
        "Aditya K Kamath",
        "Arvind Krishnamurthy",
        "Simon Peter"
      ],
      "score": 14,
      "abstract": "High GPU demands and expenses cause operators to frequently co-locate applications to improve GPU utilization. There is currently no effective method to arbitrate the PCIe link, which connects the GPU and CPU, across applications --- a critical point of contention when applications use large CPU memory to store data and stream across PCIe. We present PACE, PCIe Arbitration for Co-located Execution, which divides PCIe bandwidth across concurrent GPU applications. Arbitrating PCIe is difficult, as GPU-initiated accesses to CPU memory are fine-grained loads/stores indistinguishable from GPU memory accesses, and CPU-initiated transfers must adhere to stream semantics. PACE consists of two parts, PACE-GPU and PACE-CPU, managing accesses from the GPU and CPU, respectively, and handling the intricacies of each. PACE-GPU gates GPU-initiated accesses using credits and a few monitor GPU threads that arbitrate bandwidth at microsecond scales. PACE-CPU uses a server process that arbitrates PCIe requests while preserving CUDA stream semantics, splitting large transfers into smaller chunks so a high-priority copy never waits long behind a lower-priority one. We provide a library interposer and an LLVM recompilation pass using taint tracking, allowing integration with applications without manual code rewriting. PACE lets a latency-critical DLRM inference engine co-locate with a GNN training framework while staying within the required SLO, improving p50 and p99 inference latencies by 1.9X and 3.8X compared to MPS co-location. PACE also improves the throughput of an offloaded LLM inference framework by 73% when co-located with a PCIe-intensive process, reaching within 5% of isolated performance.",
      "matched_tags": [
        "llm inference",
        "throughput",
        "latency"
      ],
      "category_id": "llm-serving",
      "category_label": "LLM serving",
      "published": "2026-12-15T07:55:33Z",
      "abs_url": "https://arxiv.org/abs/2612.23957v1",
      "pdf_url": "https://arxiv.org/pdf/2612.23957v1",
      "source_feed": "cs.OS",
      "arxiv_id": "2612.23957v1"
    },
    {
      "rank": 2,
      "title": "Faster Program Loading on Linux",
      "authors": [
        "Rui Ueyama",
        "Takahiro Shinagawa"
      ],
      "score": 14,
      "abstract": "Loading a program on Linux is slow if the program depends on many or large shared libraries. Some programs take 100 milliseconds or more to reach main even when all the files are in the page cache. The main reason for this slowness is that the loader does too much work at startup. It builds the complete memory image of the process, serially, before the program runs, although the process often uses only a fraction of that image. We speed up loading by changing how the linker, the loader and the kernel share the work. First, the linker records which library defines each imported symbol, so that the loader does not have to search for it. Second, the linker stores relocations in a form that the kernel can apply, and the kernel applies them when a page is first accessed. Third, the loader does what remains, mapping files and resolving symbols, with multiple threads. For the first two, we extended ELF in a compatible way, so files produced by our linker still load on an unmodified Linux system, but without the speedup. Unlike prelinking, our design is compatible with ASLR. With our prototype, twelve programs, including FFmpeg, Clang and LibreOffice, load 2.7x to 11x faster. For example, FFmpeg reaches main in 20 ms instead of 104 ms. When these programs return from main immediately, they also exit with 26 to 76% less private dirty memory, because relocations are applied only to the pages that the program touches.",
      "matched_tags": [
        "page cache"
      ],
      "category_id": "memory-resource",
      "category_label": "Memory and Resource Management",
      "published": "2026-12-15T06:05:05Z",
      "abs_url": "https://arxiv.org/abs/2612.23814v1",
      "pdf_url": "https://arxiv.org/pdf/2612.23814v1",
      "source_feed": "cs.OS",
      "arxiv_id": "2612.23814v1"
    },
    {
      "rank": 3,
      "title": "BigRabbit: Concurrent Local MoE Serving with Dynamic Right-Sized Batching",
      "authors": [
        "Nengneng Yu",
        "Peiqing Chen",
        "Yuchen You",
        "Sixian Xiong"
      ],
      "score": 9,
      "abstract": "Self-hosted mixture-of-experts (MoE) models on consumer GPUs increasingly serve concurrent users and parallel agents. Because their weights exceed GPU memory, local engines keep only an expert cache on the GPU, where it competes with request state for memory. Decode throughput therefore peaks at an interior batch size that shrinks as contexts grow, and existing engines miss it: serial execution forfeits up to 6.35x decode throughput, and datacenter-style continuous batching loses up to 1.86x. We present BigRabbit, an offloaded MoE serving engine that keeps the batch right-sized throughout serving. BigRabbit rests on three ideas: (1) a performance model that predicts expert misses from only two workload parameters and provably has a unique optimal batch size; (2) an online learner that tracks this optimum, which we prove approximates an offline clairvoyant schedule without knowing future arrivals or output lengths; and (3) a CUDA virtual-memory pool that moves GPU memory between request state and the expert cache without copying, with surplus requests paused to host memory instead of recomputed. Across three consumer GPUs and MoE models from 35B to 320B parameters, BigRabbit averages 1.4% more decode time than an offline schedule that knows request lengths in advance, delivers up to 1.75x the decode throughput of Strata, the fastest open-source baseline, and completes a multi-agent build 1.13x faster than tuned Strata and up to 6.58x faster than other local engines.",
      "matched_tags": [
        "throughput"
      ],
      "category_id": "llm-serving",
      "category_label": "LLM serving",
      "published": "2026-12-14T18:57:31Z",
      "abs_url": "https://arxiv.org/abs/2612.22935v1",
      "pdf_url": "https://arxiv.org/pdf/2612.22935v1",
      "source_feed": "cs.OS",
      "arxiv_id": "2612.22935v1"
    },
    {
      "rank": 4,
      "title": "Mooring: Scaling AI Agent Sandboxing with Memory Tiering and Pooling over CXL",
      "authors": [
        "Igjae Kim",
        "Kwanghoon Choi",
        "Hongjin Kim",
        "Minho Ha"
      ],
      "score": 82,
      "abstract": "AI agents execute commands in sandboxes, typically microVMs, which wait for the LLM or a user for most of their lifetime while holding all of their memory. Memory therefore limits how many sandboxes a node can host, and short bursts of commands still exceed its cores. Snapshots and compression reclaim this memory, but the restore before the next command often takes longer than the command itself. Adding CXL memory to each node avoids the restore, but the idle pages of waiting sandboxes remain in DRAM, and one node can exhaust its memory or cores while another has spare capacity. We present Mooring, which builds on the insight that, while a sandbox waits, its memory need not stay in DRAM and its next command need not run on the same node. Within a node, memory tiering moves the pages of the longest-waiting sandboxes to CXL memory under memory pressure, where the next command accesses them without a restore. Across nodes, memory pooling shares the CXL memory, which absorbs imbalance in memory demand and enables lightweight migration: a waiting sandbox resumes on a node with idle cores and accesses its pooled memory in place. In our evaluation on a two-node testbed with a shared CXL memory device, Mooring hosted 3.6x as many sandboxes as a baseline that reserves their memory in DRAM. Commands took 1.27x their DRAM-only time, compared with 4.05x with snapshots, and pooling and migration reduced this slowdown from 1.44x to 1.28x under imbalanced load.",
      "matched_tags": [
        "sandbox"
      ],
      "category_id": "system-security",
      "category_label": "System Security",
      "published": "2026-12-14T06:31:14Z",
      "abs_url": "https://arxiv.org/abs/2612.21578v1",
      "pdf_url": "https://arxiv.org/pdf/2612.21578v1",
      "source_feed": "cs.OS",
      "arxiv_id": "2612.21578v1"
    },
    {
      "rank": 5,
      "title": "WAYFARER: Sharing Initialized Function State Across Hosts with CXL Pooled Memory",
      "authors": [
        "Igjae Kim",
        "Hongjin Kim",
        "Kwanghoon Choi",
        "Minho Ha"
      ],
      "score": 12,
      "abstract": "Serverless platforms avoid cold starts by keeping warm instances. But a warm instance's initialized state lives on one host. Requests must either go to that host and concentrate load, or pay a cold start elsewhere. CXL pooled memory could let every host start a function from one shared snapshot, but this raises three problems that existing serverless systems do not address. Hosts on a CXL pool do not see each other's cache updates, so a host may read a stale or half-written snapshot. A snapshot holds the process but not the files that initialization created, so the restored function fails when it opens them. And starting from a snapshot costs more time and memory for some functions than for others, so no single policy fits all. We present Wayfarer, a serverless system that makes initialized state a shared resource over real CXL pooled memory. Each function is captured once as a snapshot that includes its initialized files. Wayfarer publishes the snapshot once and reads it only, so hosts share it safely without hardware coherence, and any host restores the function from the pool without copying files. Wayfarer measures, per function, the cost of restoring a snapshot and of reusing another function's idle sandbox, and lets the function's latency SLO decide how each request is served and which idle instances to keep. On a real multi-host CXL pooled memory prototype, Wayfarer keeps over 4x fewer instances and up to 27% less local memory than the state-of-the-art system, while reducing tail latency by up to 4.3x without sacrificing SLO satisfaction.",
      "matched_tags": [
        "sandbox"
      ],
      "category_id": "system-security",
      "category_label": "System Security",
      "published": "2026-12-14T06:08:23Z",
      "abs_url": "https://arxiv.org/abs/2612.21551v1",
      "pdf_url": "https://arxiv.org/pdf/2612.21551v1",
      "source_feed": "cs.OS",
      "arxiv_id": "2612.21551v1"
    },
    {
      "rank": 6,
      "title": "Compact Models for One-Second Forecasts of Linux Writeback Dynamics",
      "authors": [
        "Tien-Yu Chi"
      ],
      "score": 18,
      "abstract": "Buffered writes couple application demand, dirty page-cache accumulation, background writeback, and writer throttling. We ask whether this closed-loop state can be forecast early enough to support a future proactive policy. On one ext4 Local SSD system, we collect 24 separately recorded steady, step, and burst trajectories at 200 ms resolution and evaluate offline dirty-memory forecasts one second ahead from a 25-sample history. As a systems baseline, we implement a causal Linux kernel-inspired EWMA mass-balance proxy using global dirty state and smoothed dirtying and writeout rates; it approximates part of Linux writeback's rate-based reasoning. Across twelve predictors, this proxy obtains a mean NRMSE of 0.5690 and MAE of 185.79 MiB. A 2,069-parameter GRU and a compact selective SSM reduce mean NRMSE to 0.3613 and 0.3738, respectively, while the SSM attains the lowest mean MAE of 124.98 MiB. All eleven CPU-compatible models complete the measured forecast path within 1.744 ms p95, below 0.18% of the one-second horizon. These results establish predictability and compute baselines for Linux writeback control.",
      "matched_tags": [
        "linux kernel"
      ],
      "category_id": "os-kernel-arch",
      "category_label": "OS Kernel Architecture",
      "published": "2026-12-14T01:31:23Z",
      "abs_url": "https://arxiv.org/abs/2612.21299v1",
      "pdf_url": "https://arxiv.org/pdf/2612.21299v1",
      "source_feed": "cs.OS",
      "arxiv_id": "2612.21299v1"
    },
    {
      "rank": 7,
      "title": "Shale: Co-Virtualizing Memory and Layered Storage for Forkable MicroVM Agent Sandboxes",
      "authors": [
        "Lanzheng Liu",
        "Zhihao Zhang",
        "Feng Wang",
        "Jiwu Shu"
      ],
      "score": 52,
      "abstract": "AI agents increasingly run untrusted code in forkable microVM sandboxes that require fast forking, high host density, and reusable snapshots. Existing microVM stacks provide fast copy-on-write forking for guest memory, but fail to offer the same sharing, write efficiency, and snapshot reuse across forks for writable, layered root filesystems behind isolated guest kernels. We present Shale, a virtualization architecture that co-virtualizes microVM memory and layered storage without modifying guest kernels or filesystems. By unifying guest memory translation with layered storage at the virtual machine monitor and hypervisor boundary, Shale lazily maps multi-layer images directly into guest-physical space via a shared composition index, eliminating per-sandbox block devices and image flattening. At this same boundary, Shale introduces file-backed direct-access (DAX) copy-on-write, using source-aware Extended Page Table routing to redirect modified shared pages into private sparse upper files rather than unreclaimable anonymous RAM. Finally, Shale coordinates capture and layer restacking to share initialized DAX metadata via RAM snapshots and seal private uppers directly as read-only layers. Implemented on Linux/KVM and Firecracker and evaluated across real-world sandbox workloads, Shale cuts burst fork latency by up to 15.4X, and improves concurrent sandbox density by up to 3.1X on read-heavy and over 3.4X on write-heavy workloads compared to layered block, NBD, reflink, thin-provisioning, and DAX baselines.",
      "matched_tags": [
        "sandbox"
      ],
      "category_id": "system-security",
      "category_label": "System Security",
      "published": "2026-12-13T14:41:08Z",
      "abs_url": "https://arxiv.org/abs/2612.20824v1",
      "pdf_url": "https://arxiv.org/pdf/2612.20824v1",
      "source_feed": "cs.OS",
      "arxiv_id": "2612.20824v1"
    },
    {
      "rank": 8,
      "title": "PATRONUS: Decoupling RISC-V Confidential VMs from the Hypervisor via Secure Domain Resource Management",
      "authors": [
        "Kun Lu",
        "Fengwei Zhang"
      ],
      "score": 38,
      "abstract": "The Confidential Virtual Machine (CVM) provides an isolation framework that enables cloud tenants to securely access cloud services, even when the hypervisor is untrusted or potentially compromised. However, the hypervisor can introduce attack primitives, such as interrupt injection or the abuse of address-space identifiers (ASIDs), since runtime resources remain under its control. In this paper, we present PATRONUS, a RISC-V CVM framework that relocates runtime resource management into CVM domains through hardware-software co-design. Specifically, each CVM is encapsulated within a secure domain with isolated resources and paired with a dedicated domain-visor, which manages the CVM's resources and handles vmexit events. This approach enables fully independent runtime resource management, eliminating reliance on the hypervisor. We also design a CVM-aware interrupt controller to ensure that interrupts are isolated and directed to the appropriate CVM, preventing any cross-domain interference. To support secure domain management, we introduce a Domain Switch Table that separates an isolation layer from a runtime layer to defend against malicious exploitation of the security monitor. We implement the PATRONUS prototype on an open-source RISC-V processor, and our evaluation shows only approximately 8% overhead compared to KVM, while mitigating ten known attack primitives.",
      "matched_tags": [
        "resource management"
      ],
      "category_id": "memory-resource",
      "category_label": "Memory and Resource Management",
      "published": "2026-12-13T14:33:58Z",
      "abs_url": "https://arxiv.org/abs/2612.20815v1",
      "pdf_url": "https://arxiv.org/pdf/2612.20815v1",
      "source_feed": "cs.OS",
      "arxiv_id": "2612.20815v1"
    },
    {
      "rank": 9,
      "title": "vHarness: Formally Verifying AI Agent Harnesses via a Microkernel Architecture",
      "authors": [
        "Hengbin Zhang",
        "Dong Du",
        "Erhu Feng",
        "Ming Fu"
      ],
      "score": 28,
      "abstract": "Agent harnesses control what large language models (LLMs) see and what they can do on a user's machine. Bugs in a harness can silently corrupt agent reasoning and local execution. E.g., mis-paired tool results can cause repeated work that burns tokens without progress, while unrevoked tool calls can modify files after user cancellation. Preventing these failures requires async safety, a new correctness property we define for agent harnesses. However, achieving async safety is as error-prone as concurrent programming: events can mutate shared control state while a handler waits on I/O. Existing harnesses such as Pi and DeepSeek Harness have repeatedly fixed bugs that violate async safety. We observe that while harness ecosystems (e.g., UIs and plugins) are massive and evolve rapidly, the stateful core governing async safety is compact and stable, motivating a microkernel-like split between unverified harness services and a formally verified harness kernel. We present vHarness, which isolates the control logic governing async safety in a small, verified per-session kernel while host services perform I/O asynchronously. To prove async safety in Verus, we use a three-layer verification architecture that establishes interrupt-safe causal refinement for each run-to-completion kernel call, uses induction over call sequences to prove safety across asynchronous interruptions, and composes the kernel with a model of the asynchronous host. Under these rules, the composition proof extends kernel guarantees to external effects such as tool launches. We apply vHarness to Pi and DeepSeek Harness to build veriPi and veriDSH. Across both integrations, all 17,719 upstream tests pass and all 63 evaluated failure scenarios are blocked. vHarness prevents 440 of 846 (52.0%) historical bugs in Pi and DSH, and adds only ~1 ms of turn latency (<0.5% end-to-end overhead).",
      "matched_tags": [
        "kernel architecture",
        "microkernel"
      ],
      "category_id": "os-kernel-arch",
      "category_label": "OS Kernel Architecture",
      "published": "2026-12-13T08:57:42Z",
      "abs_url": "https://arxiv.org/abs/2612.20556v1",
      "pdf_url": "https://arxiv.org/pdf/2612.20556v1",
      "source_feed": "cs.OS",
      "arxiv_id": "2612.20556v1"
    },
    {
      "rank": 10,
      "title": "LoopServe: Efficient Serving of Looped Language Models at Loop-Step Granularity",
      "authors": [
        "Sukmin Cho",
        "Jihoon Kim",
        "Seungjae Moon",
        "Sangjin Choi"
      ],
      "score": 44,
      "abstract": "Looped language models (LoopLMs) iterate a weight-shared Transformer block across multiple loop steps per token, and adaptive-depth decoding varies that depth per request or per token. Existing LLM serving systems schedule only at inter-token boundaries and treat each token as a black box. Preserving exact per-step semantics across diverse LoopLMs, depth modes, and step-indexed 2D KV policies forces prior systems into model-specific patches, while naive exact step batching still loses 36-76% of GPU time to coupled control, execution, and memory bubbles. We present LoopServe, a serving system that inserts a dedicated intra-token Step Layer below an unchanged Token Layer. Models bind their policies through a declarative loop specification, separating model diversity from one single-writer, host-owned Step State. Over this unified state, LoopServe coordinates a dedicated host Control Core, bucketed wave dispatch, and zero-copy 2D KV translation. Across four LoopLMs, LoopServe raises active-kernel GPU time to 77-90% and achieves 1.69x geomean capacity over unmodified fixed-depth vLLM under per-request depth, plus 1.38-1.80x under iso-accuracy early exit on dense models. Under identical adaptive criteria, it supports 2.0x geomean higher request rates than loop-sglang and 2.7x over patched vLLM at matched latency. The same system binds exact adaptive self-speculation in 15 LoopSpec lines, achieving 1.55x geomean capacity over fixed-depth vLLM and up to 23.8% higher saturation throughput than static self-speculation.",
      "matched_tags": [
        "serving system",
        "throughput",
        "latency",
        "vllm"
      ],
      "category_id": "llm-serving",
      "category_label": "LLM serving",
      "published": "2026-12-13T07:23:08Z",
      "abs_url": "https://arxiv.org/abs/2612.20507v1",
      "pdf_url": "https://arxiv.org/pdf/2612.20507v1",
      "source_feed": "cs.OS",
      "arxiv_id": "2612.20507v1"
    },
    {
      "rank": 11,
      "title": "Decide on a Copy, Act on Behalf: What a Process Sandbox, Can and Cannot Guarantee for Self-Evolving Agents",
      "authors": [
        "Yusheng Zheng",
        "Wenhui Zhang",
        "Cong Wang"
      ],
      "score": 66,
      "abstract": "An agent can write and run code over private data, saves successful scripts as skills, and call a hosted services using a secret key. A single poisoned input can turn this workflow against its owner: generated code may upload private data under an attacker's key, persist a malicious skill, or race the sandbox charged with containing it. Containment must hold even when the model is steered. We present SBX, an unprivileged Linux process sandbox for self-evolving agents. SBX combines Landlock, seccomp with staged writes and proxy-side credential injection. Its central challenge is a TOCTOU race in user notification: after a supervisor checks pointer arguments and permits a syscall to continue, the kernel may reread attacker-modified memory. SBX follows a mediation discipline: decide on a supervisor-owned copy, execute network calls and file opens on the worker's behalf, and continue only where Landlock or a sandbox-wide ptrace freeze protects the kernel's reread. We evaluate SBX with adversarial race harnesses. A check-then-continue baseline allowed 25,108 of 100,000 racing connections to reach forbidden destinations and 2,237 of 9,000 racing execs to execute forbidden arguments. SBX blocked every tested thread-based attack. We also test credential injection against malicious uploads, revocation of network and file authority, and rollback of staged skill changes without ptrace. SBX starts in a median 1.62 ms, compared with 191 ms for a Docker container. An authority model identifies the conditions for these guarantees and where process confinement must be complemented by agent-level state and effect control.",
      "matched_tags": [
        "sandbox",
        "tee"
      ],
      "category_id": "system-security",
      "category_label": "System Security",
      "published": "2026-12-13T01:18:09Z",
      "abs_url": "https://arxiv.org/abs/2612.20339v1",
      "pdf_url": "https://arxiv.org/pdf/2612.20339v1",
      "source_feed": "cs.OS",
      "arxiv_id": "2612.20339v1"
    },
    {
      "rank": 12,
      "title": "PPE: Pragmatic proofs of execution integrity",
      "authors": [
        "Yuxia Zhan",
        "Zachary DeStefano",
        "Michael Walfish"
      ],
      "score": 16,
      "abstract": "Imagine that you want to prove that you used cloud infrastructure to run a particular intensive computation, on some input, which produced some output. Ideally you could produce a short certificate that anyone could check, without re-executing your computation. Although cryptographers and systems security researchers have considered related questions, we argue that there is no solution that works with today's clouds, supports computations that are large enough to require the resources of a whole machine, and makes proving convenient. We attempt to fill that void, with the design, implementation, and experimental evaluation of PPE. PPE assumes that a cloud provider is trusted because prior approaches often assume that too, despite rhetoric to the contrary. PPE composes vTPMs and existing OS security into a novel synthesis. Evaluation results demonstrate that PPE is compatible with today's cloud infrastructure, creates proofs orders of magnitude more cheaply than cryptographic alternatives, and requires less trust and imposes less overhead than solutions built on TEE hardware.",
      "matched_tags": [
        "security",
        "tee"
      ],
      "category_id": "system-security",
      "category_label": "System Security",
      "published": "2026-12-12T23:47:51Z",
      "abs_url": "https://arxiv.org/abs/2612.20312v1",
      "pdf_url": "https://arxiv.org/pdf/2612.20312v1",
      "source_feed": "cs.OS",
      "arxiv_id": "2612.20312v1"
    },
    {
      "rank": 13,
      "title": "Phoenix: Cooperative CPU-GPU Scheduling with Automatic Deadline Discovery for Reliable Physical AI Pipelines",
      "authors": [
        "Vlad-Petru Nitu",
        "Konstantinos Kanellopoulos",
        "Spiros Galanopoulos",
        "Harsh Songara"
      ],
      "score": 18,
      "abstract": "A Physical AI system executes deadline-based pipelines, where missing deadlines might lead to task failure. On a heterogeneous CPU-GPU system shared with other workloads, scheduling decides whether a pipeline meets its deadline. Protecting every pipeline poses two key challenges. First, the deadline of a pipeline depends on the robot, the task, and the scene, yet existing deadline-aware schedulers require the developer to set it manually. Second, enforcing a deadline requires coordination, yet CPU and GPU schedulers work independently and rely on fixed priorities, which favor one pipeline over the others. We propose Phoenix, the first cooperative CPU-GPU scheduler that automatically discovers deadlines offline and enforces them online. Phoenix employs two key ideas. First, it pauses the processes of each pipeline in simulation and finds the largest injected pause that preserves task success. Because an injected pause costs at least as much task success as a co-running workload that causes the same delay, Phoenix profiles each pipeline only once. Second, it replaces priority with per-pipeline slack: online, a deadline manager uses this slack to prioritize pipeline threads on the CPU, throttle memory-intensive best-effort threads, and defer best-effort GPU kernels. Phoenix is applicable to a heterogeneous CPU-GPU system on a robot, on an edge server, or in the cloud. Without loss of generality, we evaluate Phoenix on an edge server that runs simulated robotic tasks with vision-language-action (VLA), simultaneous localization and mapping (SLAM), and best-effort workloads. Phoenix reduces late or dropped SLAM frames from 40-44% (fixed VLA priority) to 1.8-2.0%, and raises task success from 86.7% (fixed SLAM priority) to 95.5%. Discovered deadlines lead to the same task success as manually set ones. Phoenix requires no changes to the OS kernel, the GPU driver, or the robotics framework.",
      "matched_tags": [
        "os kernel"
      ],
      "category_id": "os-kernel-arch",
      "category_label": "OS Kernel Architecture",
      "published": "2026-12-11T23:01:35Z",
      "abs_url": "https://arxiv.org/abs/2612.19468v1",
      "pdf_url": "https://arxiv.org/pdf/2612.19468v1",
      "source_feed": "cs.OS",
      "arxiv_id": "2612.19468v1"
    },
    {
      "rank": 14,
      "title": "EATS: Energy-Aware Tile Selection for Intermittent Inference",
      "authors": [
        "Chin-Fu Kuo",
        "Yu-Yi Chu",
        "Kenny Gunawan Tjakrawinata",
        "Ya-Shu Chen"
      ],
      "score": 8,
      "abstract": "In intermittent inference, an atomic section makes no progress if it cannot finish within one active window. Depth-first inference reduces checkpoint traffic, but each tile must complete atomically. Large tiles reduce NVM overhead but may become infeasible under weak power, while small tiles incur more NVM accesses. EATS models expected tile latency and derives a feasibility condition for tile completion. EATS proposes lightweight runtime selection with admission control, using an energy-independent offline reduction that preserves the optimal configuration. We implement EATS on a real energy-harvesting platform, improving inference throughput by 33% over a fixed-tile configuration and by 100% over DynBal.",
      "matched_tags": [
        "checkpoint"
      ],
      "category_id": "fault-tolerance",
      "category_label": "Fault Tolerance",
      "published": "2026-12-11T06:30:52Z",
      "abs_url": "https://arxiv.org/abs/2612.18039v1",
      "pdf_url": "https://arxiv.org/pdf/2612.18039v1",
      "source_feed": "cs.OS",
      "arxiv_id": "2612.18039v1"
    },
    {
      "rank": 15,
      "title": "Promptly Crashed: Systematic Crash Consistency Testing for LLM Agents",
      "authors": [
        "Kangqi Zhang",
        "Wentao Ni",
        "Hejia Zhang",
        "Jishen Zhao"
      ],
      "score": 94,
      "abstract": "LLM agents are evolving into heavy file system users that execute long-horizon coding and computer-use tasks over persistent files. As these complex workflows issue millions of file system operations per task, they become increasingly prone to power outages and software crashes that corrupt data on disk. Unlike traditional storage systems such as file systems and databases, whose update protocols are engineered once and hardened over years, an LLM agent dynamically synthesizes an ad-hoc write workflow for each task; yet, what a power failure or kernel crash leaves on disk remains unstudied. Traditional crash consistency checkers fall short on agentic workloads, as they lack the agent workload semantics needed to effectively explore the huge crash state space. We propose PromptCrash, a cross-layer crash consistency checking framework for agentic LLM workloads. PromptCrash traces agent execution across the file system and agent runtime layers to map each system call to its issuing tool call, using these workload semantics to prioritize and prune crash states under the file system persistence model. Using PromptCrash, we evaluate 767 tasks across four popular agent benchmarks and multi-agent team workloads, identifying 185 crash consistency bugs across Claude Code and Codex agents. Our study further reveals that stronger LLMs can trigger even more bugs, durable snapshots remain vulnerable to crashes, and multi-agent coordination protocols amplify failures, showing that crash-safe agent systems must co-design storage durability with agent workload semantics.",
      "matched_tags": [
        "storage system",
        "file system"
      ],
      "category_id": "fs-storage",
      "category_label": "File System and Storage",
      "published": "2026-12-11T05:50:11Z",
      "abs_url": "https://arxiv.org/abs/2612.18011v1",
      "pdf_url": "https://arxiv.org/pdf/2612.18011v1",
      "source_feed": "cs.OS",
      "arxiv_id": "2612.18011v1"
    },
    {
      "rank": 16,
      "title": "PicoVMs: Deterministic, Branchable Agent Environments via Kernel-VMM Co-Design",
      "authors": [
        "Shawn Wanxiang Zhong",
        "Junxuan Liao",
        "Xiangpeng Hao",
        "Andrea C. Arpaci-Dusseau"
      ],
      "score": 18,
      "abstract": "AI agents increasingly run untrusted commands in isolated, ephemeral Linux environments. These environments need to be lightweight, branchable, and reproducible. In existing stacks, heavy, scattered state makes branching costly, and nondeterminism makes past states hard to reproduce. We introduce picoVMs, virtual machines that run these environments as deterministic state machines. PicoVMs co-design the guest kernel and virtual machine monitor (VMM) around three principles. A deviceless interface replaces virtual hardware with hypercalls, funneling all external events through one narrow boundary. Self-contained state keeps everything in guest memory, so branching needs no serialization. Deterministic execution makes state depend only on external events, so a compact journal of them rebuilds any past state. We build Picobox, a picoVM for unmodified Linux container images. Host-coordinated memory management lets the host zero and reclaim memory, so environments start fast and stay small. A direct-access container filesystem shares images across environments and serves files from memory. A host fork branches an environment, sharing unmodified pages copy-on-write. With an 8.5 kLoC kernel and VMM, Picobox runs the reference solutions of 98.7% of 1,067 tasks across six agent benchmarks and replays them identically. Compared with Kata Containers on Firecracker, it cold-starts in 1.58 ms, runs tasks 1.34x faster, packs 178x more idle environments, and branches up to 314x faster. Picobox is open source at https://github.com/picovm/picobox.",
      "matched_tags": [
        "filesystem"
      ],
      "category_id": "fs-storage",
      "category_label": "File System and Storage",
      "published": "2026-12-10T11:57:41Z",
      "abs_url": "https://arxiv.org/abs/2612.16603v2",
      "pdf_url": "https://arxiv.org/pdf/2612.16603v2",
      "source_feed": "cs.OS",
      "arxiv_id": "2612.16603v2"
    },
    {
      "rank": 17,
      "title": "FerroLens: Detecting Flawed Safety Comments and Resulting Soundness Bugs in Rust-for-Linux",
      "authors": [
        "Priya Govindasamy",
        "Dylan Zueck",
        "Yuan Tan",
        "Joseph Bursey"
      ],
      "score": 46,
      "abstract": "The Rust language's type system and ownership model guarantee memory safety, eliminating many classes of bugs at compile time. As a result, Rust is being adopted in critical system software, including the Linux kernel, which now supports writing kernel modules and drivers in Rust, under the name Rust-for-Linux (R4L). Unfortunately, the aforementioned guarantees only apply to safe Rust code. However, safe Rust restricts certain operations that are necessary in the kernel, such as managing raw pointers and interacting with C code. As a result, in the Linux kernel, unsafe Rust code is used heavily for these operations. Since the compiler cannot guarantee the soundness of such code, developers are required to write down their reasoning for why the code is sound in the form of safety comments. Unfortunately, as we will show, developers make mistakes in their reasoning, resulting in flawed safety comments, which can result in soundness bugs. In this paper, we introduce a tool named FerroLens, which searches R4L's codebase for flawed safety comments as well as soundness bugs that can result from them. FerroLens has already found 391 flawed comments. Additionally, it has helped us detect 26 soundness bugs in the kernel.",
      "matched_tags": [
        "kernel module",
        "linux kernel"
      ],
      "category_id": "os-kernel-arch",
      "category_label": "OS Kernel Architecture",
      "published": "2026-12-09T23:50:35Z",
      "abs_url": "https://arxiv.org/abs/2612.15912v1",
      "pdf_url": "https://arxiv.org/pdf/2612.15912v1",
      "source_feed": "cs.OS",
      "arxiv_id": "2612.15912v1"
    },
    {
      "rank": 18,
      "title": "AgentsOS: A Bare-Metal Rust OS Kernel for Multi-Agent Systems",
      "authors": [
        "Huanyu Qu",
        "Weihao Zhang",
        "Yitong Zhou",
        "Lukai Li"
      ],
      "score": 26,
      "abstract": "AI agents are evolving from single assistants into large teams of cooperating workers sharing one machine. Hosting them requires managing hundreds to thousands of event-driven agents efficiently and running agent-generated code inside task environments composed on the fly. Conventional kernels assume the opposite: pre-built programs and environments configured ahead of execution. Agents therefore run as user-space processes, fragmenting each agent's state and generated code across processes, interpreters, and sandboxes. We present AgentsOS, an operating system kernel rebuilt around AI agents. AgentsOS centers the kernel on agents and combines three abstractions under one execution model, where an active agent runs a live program stream inside a runtime-composed environment. (1) Long-lived agents and transient activities coordinate through a kernel-wide subscription index. (2) Live program streams splice newly generated assembly-level fragments directly into native execution and let agents revise upcoming fragments on the fly. (3) Runtime-composed environments act as task-specific on-demand kernels that bind a task's memory regions and callable interfaces at runtime without a restart. Across 128-way Terminal-Bench tasks, AgentsOS cuts peak memory by 3.4-9.9x and CPU by 1.7-5.4x over Codex and Claude Code (widening to 5.0-14.5x and 3.1-8.6x without model latency), and by 22x and 15x over DeepSeek Harness (dsh), which OOMs in the matched 32 GB VM and requires 64 GB. On production-trace replay, AgentsOS scales to 10,000 agents in 643 MB with 9.5-10.6x less CPU than a Linux asyncio VM (10.4-11.9x minus libslirp, 14-22x vs. CLIs).",
      "matched_tags": [
        "operating system",
        "os kernel"
      ],
      "category_id": "os-kernel-arch",
      "category_label": "OS Kernel Architecture",
      "published": "2026-12-09T19:03:36Z",
      "abs_url": "https://arxiv.org/abs/2612.15688v1",
      "pdf_url": "https://arxiv.org/pdf/2612.15688v1",
      "source_feed": "cs.OS",
      "arxiv_id": "2612.15688v1"
    },
    {
      "rank": 19,
      "title": "Gluttony: Safely Feeding the Hubris Embedded Kernel a Second Core",
      "authors": [
        "Roman Meier",
        "Benedikt Falk",
        "Zikai Liu",
        "Timothy Roscoe"
      ],
      "score": 26,
      "abstract": "Single-core embedded microkernels are a common design choice for critical embedded systems like roots-of-trust: their small footprint, predictable scheduling, and synchronous, blocking IPC semantics make them easier to maintain and reason about correctness of their applications. However, a single core limits performance. As vendors introduce multicore embedded processor variants, the question arises of how to evolve critical software to multiple cores. A conventional lock-based kernel might no longer deliver the same concurrency environment to applications, violating the assumptions baked into their design. We present a different approach: evolve an existing, commercial single-core microkernel with precise IPC behavior - Hubris - to a multikernel which preserves its important synchronous IPC semantics but which can exploit extra cores for performance. We introduce lightweight ghost tasks which allow true parallelism in the system while guaranteeing the ordering and communication properties provided by a single-core system. We specify the constraints that applications must satisfy to work in this environment. Using microbenchmarks and an example IoT networked sensing application, we show on real hardware that the resulting multikernel provides the same properties with the desired throughput improvement over the single-kernel version, incurring modest overhead due to communications while supporting real-time workloads impossible on a single core.",
      "matched_tags": [
        "microkernel"
      ],
      "category_id": "os-kernel-arch",
      "category_label": "OS Kernel Architecture",
      "published": "2026-12-09T18:19:43Z",
      "abs_url": "https://arxiv.org/abs/2612.15415v1",
      "pdf_url": "https://arxiv.org/pdf/2612.15415v1",
      "source_feed": "cs.OS",
      "arxiv_id": "2612.15415v1"
    },
    {
      "rank": 20,
      "title": "Authorizing Agent Tool Calls on Clean Model State",
      "authors": [
        "Xu Zheng",
        "Shouwei Gao",
        "Chao Shi",
        "Zhuomin Chen"
      ],
      "score": 25,
      "abstract": "Large language model (LLM) agents read emails, documents, and web pages written by third parties, and then call tools, such as sending email or transferring money, with the user's authority. Instructions hidden in that content, known as indirect prompt injection, can turn these tool calls against the user. Defenses built into agent frameworks add the framework to the trusted computing base, and their rules force a hard choice. They block valid calls after the first untrusted read, ask the user about every call, or let a model judge each call over text the attacker controls. We observe that a tool call can be authorized on the model state from before the session read any untrusted data. Untrusted data may shape when the agent acts and what it writes, while the targets of a call, such as an email recipient or a file path, can be checked against the user's request alone. We build Escrow, a reference monitor in the LLM serving layer below untrusted agent frameworks. Escrow tags every input token with its source and holds each side-effecting call once the session has read untrusted data. It runs the call when a fork of the clean state names the same targets, and asks the user otherwise. The checks use token-level calls that serving engines already provide, so one controller runs unchanged on stock SGLang, vLLM, and llama.cpp. Optional engine extensions keep the clean state in GPU memory without deadlocks under memory pressure and let auditors replay each release decision. On the AgentDojo and AgentDyn benchmarks, including adaptive attacks, Escrow completes as many tasks as asking the user about every call, runs no attacker-supplied target without approval, and asks the user 15% to 19% less often. While the saved state fits in GPU memory, its throughput stays within 12% of the strongest tuned serving baseline.",
      "matched_tags": [
        "llm serving",
        "throughput",
        "vllm"
      ],
      "category_id": "llm-serving",
      "category_label": "LLM serving",
      "published": "2026-12-09T16:39:27Z",
      "abs_url": "https://arxiv.org/abs/2612.15274v1",
      "pdf_url": "https://arxiv.org/pdf/2612.15274v1",
      "source_feed": "cs.OS",
      "arxiv_id": "2612.15274v1"
    }
  ]
};
