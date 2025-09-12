# **Code Editor - Repl.it Clone**

- **Project:** Develop an online code editor with session creation and IDE functionality.
- **Reference:** [YouTube Guide](https://youtu.be/s0kBqGpThp0?si=eCuSOohDxT7aM_2B)

Online IDE for long running backend/frontend apps

1. Online IDE for long running backend/frontend apps
2. Ability to start a fresh environment (in Rust, Go,Python, Node, React ...)
3. Ability to autoscale servers with users
4. Run code in an isolated environment

What we’re NOT building, but good to haves

1. Authentication (Login with google)
2. Extremely good UI

Requirements
User should be able to start a new environment in a selected stack
User should be taken to a basic boilerplate repl for that environment
User should be able to edit and save their code somewhere
User should be able to run code (both long running and short running)

1. Remote Code Execution
2. Long Running Process
3. Shell access inside browser
4. File Storage

# System Design

1. MonoLith {Execution Service}
   - Keep base code in s3
   - bring all supported languages to this machine

2. when you start a project, send a request to that service,
   copy over the base code to a new place, like id1 of code where all user code exists

3. Initialise a WebSocket connection

4. take a few second to load files, get files lazily from server

5. let user edit the files
   whole files v/s specific part of code

- less data
- collaboration

6. rnning the code/ execution
   Clean up resources
1. Wait for a bit-before removing the folder
1. Flush to S3
1. Stop any lingering process

DownSide:

1. Remote code execution
2. Single server setup, doesn't autoscale
3. Port conflicts between two users (every user is sharing resources on the same server)
4. Terminal is very ad-hoc/first principles

what to add:

1. put linting etc
2. optimise for code reptition, maybe use monorepo

introduce pty{pseudo terminal}
use xterm.js to use in browser

other approach
use pty, startup a terminal in backend, then relay data b/w browser and pty

# Cloud Specific AutoScaling

Upsides

1. Easy to do
2. Provides you a way to securely run code
3. Autoscales
4. No port conflicts

Downsides

1. Bootup time (not a huge problem)
2. Over provisioned servers
3. Not cloud agnostic

# kubernetes

we will use containers, so it will all have same port
now we want to start containers on demand, so we use k8s
it's a container orchestrator

cluster of machines, and then describe in a single file how to run multiple containers

Not just a file, you could add and remove containers by doing a function call

but they all have same ip

services don't let you do path based routing

path based routing
say 2 link, pod1.repl.it, pod2.repl.it so we want to hit diff machine based on link
basically we setup a ingress in between which lets you do this

ingress let's you do that

```mermaid
flowchart LR
    subgraph Cluster["Kubernetes Cluster"]
        subgraph Pod1["Pod1"]
            P1[Pod]
            S1[Service]
            P1 <---> S1
        end

        subgraph Pod2["Pod2"]
            P2[Pod]
            S2[Service]
            P2 <---> S2
        end

        I1[Ingress]
        I2[Ingress]

        S1 --> I1
        S2 --> I2
    end

    I1 --> Node[Node]
    I2 --> React[React]

    %% External URLs
    Client1["pod1.repl.it"] --> S1
    Client2["pod2.repl.it"] --> S2

```

might exist in different nodes as well

# final architecture

Step 1 - Start a k8s cluster, set some autoscaling policies on the nodes
Step 2 - Attach an ingress controller to the cluster (one time)
Step 3 - Point your DNS to the IP of the ingress controller
Step 4 - As people start repls, start a pod, service and ingress for them
Step 4 - As people leave repls, stop the respective pod, service and ingress
Step 5 - Cluster will autoscale based on the policies you added

we have 3 services and k8s cluster

1. Simple HTTP API - startup repl
2. Runner Service - web socket service
3. Orchestrator - tell orchestrator to spin up a pod
4. Execution - Tell the orchestrator to start a pod;Tells it to pull the code from S3
   Callout - 1. Caching is super helpful here 2. You can maintain a warm pool of pods that you can auto assign immediately
5. Let the user edit a file, send over diff over the ws layer
6. Terminal Access
7. Access the process, destroy the service

why is it secure:
Remote code runs in a pod
Pod has restricted permissions
Pod has resource limits (only 2CPUs for example)
Pod has it’s own network (no port conflict)

Starting a new runner is as simple as starting a pod
As the CPU usage goes up and more pods get added,
All you have to do is increase the number of nodes in your cluster

Few callouts that might feel like good to haves

1. User can inspect your ws codebase (not good). They can stop this process as well.
   Fixing this might involve starting a parent process which takes inputs from the user and forwards it to the container through a socket
2. User can still reboot your machine (can do the same on replit)

Few advance things that repl.it does

1. Nix for reproducible builds
2. Network mounts to allow users to get 250Gb space on each repl
3. repl.it doesn’t let the user directly connect to the pod, but most probably relays information via a relay ws server

start cluster on vultr, takes you to a page to manage cluster
you get a yml file with creds to connect to cluster

Attach an ingress controller to cluster
startup the cluster: `kubectl create namespace ingress-nginx`
to make it running: `kuectl apply -f ingress-controller.yaml`

---

to basically run these we need a aws s3 bucket
for which we are broke
