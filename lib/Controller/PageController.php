<?php

namespace OCA\DuplicateFinder\Controller;

use OCA\Viewer\Event\LoadViewer;
use OCP\App\IAppManager;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http\TemplateResponse;
use OCP\AppFramework\Services\IInitialState;
use OCP\EventDispatcher\IEventDispatcher;
use OCP\IRequest;

class PageController extends Controller
{
    public const PRO_COMPANION_APP_ID = 'duplicatefinder_pro';

    protected $appName;

    /** @var IEventDispatcher */
    private $eventDispatcher;

    /** @var ?IAppManager */
    private $appManager;

    /** @var ?IInitialState */
    private $initialState;

    public function __construct(
        $appName,
        IRequest $request,
        IEventDispatcher $eventDispatcher,
        ?IAppManager $appManager = null,
        ?IInitialState $initialState = null
    ) {
        parent::__construct($appName, $request);

        $this->appName = $appName;
        $this->eventDispatcher = $eventDispatcher;
        $this->appManager = $appManager;
        $this->initialState = $initialState;
    }

    /**
     * @NoAdminRequired
     * @NoCSRFRequired
     * Render default index template
     *
     * @return TemplateResponse
     */
    public function index(): TemplateResponse
    {
        $this->eventDispatcher->dispatch(LoadViewer::class, new LoadViewer());
        if ($this->initialState !== null) {
            $proInstalled = false;
            if ($this->appManager !== null) {
                try {
                    $proInstalled = (bool)$this->appManager->isEnabledForUser(self::PRO_COMPANION_APP_ID);
                } catch (\Throwable $e) {
                    $proInstalled = false;
                }
            }
            $this->initialState->provideInitialState('pro_companion_installed', $proInstalled);
        }
        $response = new TemplateResponse($this->appName, 'App');

        return $response;
    }
}
